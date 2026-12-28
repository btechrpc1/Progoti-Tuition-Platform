import { randomUUID } from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import {
  ASSIGNMENT_MATERIAL_BUCKET,
  ASSIGNMENT_MATERIAL_MAX_FILE_SIZE,
  ASSIGNMENT_MATERIAL_ROOT,
  supabaseStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ assignmentId: string }>;
};

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

function validPdf(bytes: Uint8Array) {
  return Buffer.from(bytes.subarray(0, 5)).toString() === "%PDF-";
}

function safeFilename(value: string) {
  const cleaned = value
    .replace(/[\\/]/g, "_")
    .replace(/[^\p{L}\p{N}._ -]/gu, "_")
    .trim()
    .slice(0, 180);
  return cleaned.toLowerCase().endsWith(".pdf")
    ? cleaned
    : `${cleaned || "study-material"}.pdf`;
}

async function getAssignmentAccess(
  db: ReturnType<typeof createDb>,
  assignmentId: string,
  user: { id: string; role: string },
) {
  const assignment = await db.orm.public.Assignment
    .where({ id: assignmentId })
    .first();

  if (!assignment) return { error: "Assignment not found.", status: 404 } as const;

  const batch = await db.orm.public.Batch
    .where({ id: assignment.batchId })
    .first();

  if (!batch || batch.status !== "ACTIVE") {
    return { error: "Assignment is unavailable.", status: 404 } as const;
  }

  if (user.role === "TUTOR") {
    if (batch.tutorId !== user.id) {
      return { error: "You cannot access this assignment.", status: 403 } as const;
    }
  } else if (user.role === "STUDENT") {
    if (assignment.status !== "PUBLISHED") {
      return { error: "Published assignment not found.", status: 404 } as const;
    }

    const enrollment = await db.orm.public.BatchStudent
      .where({
        batchId: assignment.batchId,
        studentId: user.id,
        status: "ACTIVE",
      })
      .first();

    if (!enrollment) {
      return { error: "Active batch enrollment is required.", status: 403 } as const;
    }
  } else {
    return { error: "Only tutors and enrolled students can access materials.", status: 403 } as const;
  }

  return { assignment, batch } as const;
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);

  const { assignmentId } = await params;
  if (!assignmentId?.trim() || assignmentId.length > 128) {
    return errorResponse("A valid assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const access = await getAssignmentAccess(db, assignmentId, user);
    if (access.error) return errorResponse(access.error, access.status);

    const attachments = await db.orm.public.AssignmentAttachment
      .where({
        assignmentId,
        type: "RESOURCE",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .all();

    const materials = [];

    for (const attachment of attachments) {
      const expectedPrefix =
        `${ASSIGNMENT_MATERIAL_ROOT}/${access.assignment.id}/`;

      const storagePath = attachment.storagePath;
      if (
        typeof storagePath !== "string" ||
        !storagePath.startsWith(expectedPrefix)
      ) continue;

      const storage = supabaseStorage.storage.from(ASSIGNMENT_MATERIAL_BUCKET);
      const filename =
        typeof attachment.originalFilename === "string"
          ? attachment.originalFilename
          : "study-material.pdf";
      const [viewResult, downloadResult] = await Promise.all([
        storage.createSignedUrl(storagePath, 300),
        storage.createSignedUrl(storagePath, 300, {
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
          "ASSIGNMENT MATERIAL SIGNED URL FAILED:",
          viewResult.error?.message ?? downloadResult.error?.message,
        );
        continue;
      }

      materials.push({
        id: attachment.id,
        filename: attachment.originalFilename,
        sizeBytes: attachment.sizeBytes,
        createdAt: attachment.createdAt,
        viewUrl: viewResult.data.signedUrl,
        downloadUrl: downloadResult.data.signedUrl,
        expiresInSeconds: 300,
      });
    }

    return NextResponse.json(
      { success: true, materials },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("ASSIGNMENT MATERIALS GET FAILED:", error);
    return errorResponse("Unable to load study materials.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT MATERIALS DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(
  request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can upload study materials.", 403);
  }

  const { assignmentId } = await params;
  if (!assignmentId?.trim() || assignmentId.length > 128) {
    return errorResponse("A valid assignment id is required.", 400);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("Invalid multipart form data.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return errorResponse("A PDF file is required.", 400);
  }
  if (file.size === 0 || file.size > ASSIGNMENT_MATERIAL_MAX_FILE_SIZE) {
    return errorResponse("PDF must be between 1 byte and 10 MB.", 400);
  }
  if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
    return errorResponse("Only PDF files are allowed.", 400);
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return errorResponse("Unable to read the uploaded PDF.", 400);
  }
  if (!validPdf(bytes)) {
    return errorResponse("File contents do not match a valid PDF signature.", 400);
  }

  const db = createDb();
  let uploadedPath: string | null = null;

  try {
    await db.connect();

    const access = await getAssignmentAccess(db, assignmentId, user);
    if (access.error) return errorResponse(access.error, access.status);

    const path =
      `${ASSIGNMENT_MATERIAL_ROOT}/${assignmentId}/${user.id}/${randomUUID()}.pdf`;

    const { error: uploadError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .upload(path, Buffer.from(bytes), {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("ASSIGNMENT MATERIAL UPLOAD FAILED:", uploadError.message);
      return errorResponse("PDF storage upload failed.", 502);
    }
    uploadedPath = path;

    const attachment = await db.orm.public.AssignmentAttachment.create({
      id: randomUUID(),
      assignmentId,
      uploadedById: user.id,
      questionId: null,
      type: "RESOURCE",
      bucket: ASSIGNMENT_MATERIAL_BUCKET,
      storagePath: path,
      originalFilename: safeFilename(file.name),
      mimeType: "application/pdf",
      sizeBytes: file.size,
      createdAt: Temporal.Now.instant(),
    });

    uploadedPath = null;

    return NextResponse.json(
      {
        success: true,
        message: "Study material PDF uploaded successfully.",
        material: {
          id: attachment.id,
          filename: attachment.originalFilename,
          sizeBytes: attachment.sizeBytes,
        },
      },
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("ASSIGNMENT MATERIAL UPLOAD FAILED:", error);
    if (uploadedPath) {
      await supabaseStorage.storage
        .from(ASSIGNMENT_MATERIAL_BUCKET)
        .remove([uploadedPath])
        .catch((cleanupError) => {
          console.error("ASSIGNMENT MATERIAL CLEANUP FAILED:", cleanupError);
        });
    }
    return errorResponse("Unable to upload study material.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT MATERIAL UPLOAD DB CLOSE FAILED:", error);
    });
  }
}

export async function DELETE(
  request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can delete study materials.", 403);
  }

  const { assignmentId } = await params;
  const attachmentId =
    new URL(request.url).searchParams.get("attachmentId")?.trim() ?? "";

  if (!assignmentId?.trim() || !attachmentId) {
    return errorResponse("Assignment and attachment ids are required.", 400);
  }

  const db = createDb();
  try {
    await db.connect();

    const access = await getAssignmentAccess(db, assignmentId, user);
    if (access.error) return errorResponse(access.error, access.status);

    const attachment = await db.orm.public.AssignmentAttachment
      .where({
        id: attachmentId,
        assignmentId,
        uploadedById: user.id,
        type: "RESOURCE",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .first();

    if (!attachment || typeof attachment.storagePath !== "string") {
      return errorResponse("Study material not found.", 404);
    }

    const storagePath = attachment.storagePath;
    if (
      !storagePath.startsWith(
        `${ASSIGNMENT_MATERIAL_ROOT}/${assignmentId}/${user.id}/`,
      )
    ) {
      return errorResponse("Study material not found.", 404);
    }

    const { error: removeError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .remove([storagePath]);

    if (removeError) {
      console.error("ASSIGNMENT MATERIAL DELETE FAILED:", removeError.message);
      return errorResponse("Unable to delete PDF from storage.", 502);
    }

    await db.orm.public.AssignmentAttachment
      .where({ id: attachment.id, assignmentId, uploadedById: user.id })
      .delete();

    return NextResponse.json(
      { success: true, message: "Study material deleted successfully." },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("ASSIGNMENT MATERIAL DELETE FAILED:", error);
    return errorResponse("Unable to delete study material.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT MATERIAL DELETE DB CLOSE FAILED:", error);
    });
  }
}
