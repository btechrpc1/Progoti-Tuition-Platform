import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import {
  ASSIGNMENT_MATERIAL_BUCKET,
  supabaseStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

const QUESTION_PAPER_ROOT = "assignment-question-papers";

type RouteContext = {
  params: Promise<{ assignmentId: string; attachmentId: string }>;
};

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "STUDENT") {
    return errorResponse("Only enrolled students can view question papers.", 403);
  }

  const { assignmentId, attachmentId } = await params;
  if (
    !assignmentId?.trim() ||
    assignmentId.length > 128 ||
    !attachmentId?.trim() ||
    attachmentId.length > 128
  ) {
    return errorResponse("Valid assignment and attachment ids are required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment || assignment.status !== "PUBLISHED") {
      return errorResponse("Published assignment not found.", 404);
    }

    const batch = await db.orm.public.Batch
      .where({ id: assignment.batchId })
      .first();

    if (!batch || batch.status !== "ACTIVE") {
      return errorResponse("Assignment is unavailable.", 404);
    }

    const enrollment = await db.orm.public.BatchStudent
      .where({
        batchId: assignment.batchId,
        studentId: user.id,
        status: "ACTIVE",
      })
      .first();

    if (!enrollment) {
      return errorResponse("Active batch enrollment is required.", 403);
    }

    const attachment = await db.orm.public.AssignmentAttachment
      .where({
        id: attachmentId,
        assignmentId,
        uploadedById: batch.tutorId,
        type: "QUESTION_PDF",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .first();

    if (!attachment || typeof attachment.storagePath !== "string") {
      return errorResponse("Question paper not found.", 404);
    }

    const expectedPrefix =
      `${QUESTION_PAPER_ROOT}/${assignmentId}/${batch.tutorId}/`;

    if (
      !attachment.storagePath.startsWith(expectedPrefix) ||
      !attachment.storagePath.toLowerCase().endsWith(".pdf")
    ) {
      return errorResponse("Invalid question paper storage path.", 400);
    }

    const filename =
      typeof attachment.originalFilename === "string" &&
      attachment.originalFilename.trim()
        ? attachment.originalFilename
        : "question-paper.pdf";

    const storage = supabaseStorage.storage.from(ASSIGNMENT_MATERIAL_BUCKET);
    const [viewResult, downloadResult] = await Promise.all([
      storage.createSignedUrl(attachment.storagePath, 300),
      storage.createSignedUrl(attachment.storagePath, 300, {
        download: filename,
      }),
    ]);

    if (
      viewResult.error ||
      downloadResult.error ||
      !viewResult.data?.signedUrl ||
      !downloadResult.data?.signedUrl
    ) {
      console.error(
        "QUESTION PAPER SIGNED URL FAILED:",
        viewResult.error?.message ?? downloadResult.error?.message,
      );
      return errorResponse("Unable to create question paper links.", 502);
    }

    return NextResponse.json(
      {
        success: true,
        paper: {
          id: attachment.id,
          filename,
          sizeBytes: attachment.sizeBytes,
          createdAt: attachment.createdAt,
          viewUrl: viewResult.data.signedUrl,
          downloadUrl: downloadResult.data.signedUrl,
          expiresInSeconds: 300,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION PAPER GET FAILED:", error);
    return errorResponse("Unable to load question paper.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("QUESTION PAPER GET DB CLOSE FAILED:", error);
    });
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can delete question papers.", 403);
  }

  const { assignmentId, attachmentId } = await params;
  if (!assignmentId?.trim() || !attachmentId?.trim()) {
    return errorResponse("Valid assignment and attachment ids are required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment) return errorResponse("Assignment not found.", 404);
    if (assignment.status !== "DRAFT") {
      return errorResponse("Question papers can only be deleted from draft assignments.", 409);
    }

    const batch = await db.orm.public.Batch
      .where({ id: assignment.batchId })
      .first();

    if (!batch || batch.tutorId !== user.id) {
      return errorResponse("You cannot access this assignment.", 403);
    }

    const attachment = await db.orm.public.AssignmentAttachment
      .where({
        id: attachmentId,
        assignmentId,
        uploadedById: user.id,
        type: "QUESTION_PDF",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .first();

    if (!attachment || typeof attachment.storagePath !== "string") {
      return errorResponse("Question paper not found.", 404);
    }

    const expectedPrefix =
      `${QUESTION_PAPER_ROOT}/${assignmentId}/${user.id}/`;

    if (
      !attachment.storagePath.startsWith(expectedPrefix) ||
      !attachment.storagePath.endsWith(".pdf")
    ) {
      return errorResponse("Invalid question paper storage path.", 400);
    }

    const job = await db.orm.public.AssignmentExtractionJob
      .where({ attachmentId, assignmentId })
      .first();

    if (job?.status === "APPROVED") {
      return errorResponse(
        "This PDF has approved questions. Keep it as a record; deleting approved papers is not supported.",
        409,
      );
    }

    await db.transaction(async (tx) => {
      if (job) {
        await tx.orm.public.AssignmentExtractionJob
          .where({ id: job.id, assignmentId })
          .delete();
      }

      await tx.orm.public.AssignmentAttachment
        .where({
          id: attachment.id,
          assignmentId,
          uploadedById: user.id,
          type: "QUESTION_PDF",
        })
        .delete();
    });

    const { error: removeError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .remove([attachment.storagePath]);

    if (removeError) {
      console.error("QUESTION PAPER STORAGE CLEANUP REQUIRED:", removeError.message);

      return NextResponse.json(
        {
          success: true,
          message: "Question paper record deleted. Storage cleanup needs attention.",
          cleanupWarning: true,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return NextResponse.json(
      { success: true, message: "Question paper deleted successfully." },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION PAPER DELETE FAILED:", error);
    return errorResponse("Unable to delete question paper.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("QUESTION PAPER DELETE DB CLOSE FAILED:", error);
    });
  }
}
