import { randomUUID } from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import {
  ASSIGNMENT_MATERIAL_BUCKET,
  ASSIGNMENT_MATERIAL_MAX_FILE_SIZE,
  supabaseStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

const MODEL_ANSWER_ROOT = "assignment-model-answers";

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
    : `${cleaned || "model-answer"}.pdf`;
}

function isModelAnswerPath(
  path: unknown,
  assignmentId: string,
  tutorId: string,
) {
  return (
    typeof path === "string" &&
    path.startsWith(
      `${MODEL_ANSWER_ROOT}/${assignmentId}/${tutorId}/`,
    ) &&
    path.toLowerCase().endsWith(".pdf")
  );
}

function isUsableModelAnswerAttachment(
  attachment: unknown,
  assignmentId: string,
  tutorId: string,
): attachment is {
  id: string;
  storagePath: string;
  originalFilename: string;
  sizeBytes: number;
  createdAt: unknown;
} {
  if (typeof attachment !== "object" || attachment === null) {
    return false;
  }

  const record = attachment as Record<string, unknown>;

  return (
    typeof record.id === "string" &&
    isModelAnswerPath(record.storagePath, assignmentId, tutorId) &&
    typeof record.originalFilename === "string" &&
    typeof record.sizeBytes === "number"
  );
}

async function getAccess(
  db: ReturnType<typeof createDb>,
  assignmentId: string,
  user: { id: string; role: string },
) {
  const assignment = await db.orm.public.Assignment
    .where({ id: assignmentId })
    .first();

  if (!assignment) {
    return { error: "Assignment not found.", status: 404 } as const;
  }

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

    return { assignment, batch } as const;
  }

  if (user.role !== "STUDENT") {
    return { error: "Only tutors and enrolled students can access model answers.", status: 403 } as const;
  }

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

  const attempts = await db.orm.public.AssignmentAttempt
    .where({
      assignmentId,
      studentId: user.id,
    })
    .all();

  const hasSubmittedAttempt = attempts.some(
    (attempt) =>
      ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED"].includes(
        String(attempt.status),
      ) && attempt.submittedAt != null,
  );

  if (!hasSubmittedAttempt) {
    return {
      error: "Submit your examination before viewing the model answer.",
      status: 403,
    } as const;
  }

  return { assignment, batch } as const;
}

async function signedModelAnswer(attachment: {
  id: string;
  storagePath: string;
  originalFilename: string;
  sizeBytes: number;
  createdAt: unknown;
}) {
  const storage = supabaseStorage.storage.from(
    ASSIGNMENT_MATERIAL_BUCKET,
  );

  const filename = attachment.originalFilename || "model-answer.pdf";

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
      "MODEL ANSWER SIGNED URL FAILED:",
      viewResult.error?.message ?? downloadResult.error?.message,
    );
    return null;
  }

  return {
    id: attachment.id,
    filename,
    sizeBytes: attachment.sizeBytes,
    createdAt: attachment.createdAt,
    viewUrl: viewResult.data.signedUrl,
    downloadUrl: downloadResult.data.signedUrl,
    expiresInSeconds: 300,
  };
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

    const access = await getAccess(db, assignmentId, user);

    if (
      "error" in access &&
      typeof access.error === "string" &&
      typeof access.status === "number"
    ) {
      return errorResponse(access.error, access.status);
    }

    const tutorId = String(access.batch.tutorId);

    const attachments = await db.orm.public.AssignmentAttachment
      .where({
        assignmentId,
        uploadedById: tutorId,
        type: "RESOURCE",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .all();

    const matching = attachments
      .filter((attachment) =>
        isUsableModelAnswerAttachment(
          attachment,
          assignmentId,
          tutorId,
        ),
      )
      .sort(
        (a, b) =>
          new Date(String(b.createdAt)).getTime() -
          new Date(String(a.createdAt)).getTime(),
      );

    const attachment = matching[0];

    if (!attachment) {
      return NextResponse.json(
        {
          success: true,
          available: false,
          message: "Your tutor has not uploaded the model answer sheet yet.",
          modelAnswer: null,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const modelAnswer = await signedModelAnswer({
      id: attachment.id,
      storagePath: attachment.storagePath,
      originalFilename: attachment.originalFilename,
      sizeBytes: attachment.sizeBytes,
      createdAt: attachment.createdAt,
    });

    if (!modelAnswer) {
      return errorResponse("Unable to create model answer links.", 502);
    }

    return NextResponse.json(
      { success: true, available: true, modelAnswer },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("MODEL ANSWER GET FAILED:", error);
    return errorResponse("Unable to load model answer.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("MODEL ANSWER GET DB CLOSE FAILED:", error);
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
    return errorResponse("Only tutors can upload model answers.", 403);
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

  if (
    file.size === 0 ||
    file.size > ASSIGNMENT_MATERIAL_MAX_FILE_SIZE
  ) {
    return errorResponse("PDF must be between 1 byte and 10 MB.", 400);
  }

  if (
    file.type !== "application/pdf" ||
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    return errorResponse("Only PDF files are allowed.", 400);
  }

  let bytes: Uint8Array;

  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return errorResponse("Unable to read the uploaded PDF.", 400);
  }

  if (!validPdf(bytes)) {
    return errorResponse(
      "File contents do not match a valid PDF signature.",
      400,
    );
  }

  const db = createDb();
  let uploadedPath: string | null = null;

  try {
    await db.connect();

    const access = await getAccess(db, assignmentId, user);

    if (
      "error" in access &&
      typeof access.error === "string" &&
      typeof access.status === "number"
    ) {
      return errorResponse(access.error, access.status);
    }

    const path =
      `${MODEL_ANSWER_ROOT}/${assignmentId}/${user.id}/${randomUUID()}.pdf`;

    const { error: uploadError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .upload(path, Buffer.from(bytes), {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("MODEL ANSWER UPLOAD FAILED:", uploadError.message);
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

    const previousAttachments = await db.orm.public.AssignmentAttachment
      .where({
        assignmentId,
        uploadedById: user.id,
        type: "RESOURCE",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .all();

    for (const previous of previousAttachments) {
      const previousPath = previous.storagePath;

      if (
        previous.id === attachment.id ||
        typeof previousPath !== "string" ||
        !isModelAnswerPath(previousPath, assignmentId, user.id)
      ) {
        continue;
      }

      const { error: removeError } = await supabaseStorage.storage
        .from(ASSIGNMENT_MATERIAL_BUCKET)
        .remove([previousPath]);

      if (removeError) {
        console.error(
          "OLD MODEL ANSWER STORAGE CLEANUP FAILED:",
          removeError.message,
        );
        continue;
      }

      await db.orm.public.AssignmentAttachment
        .where({ id: previous.id, assignmentId, uploadedById: user.id })
        .delete();
    }

    return NextResponse.json(
      {
        success: true,
        message: "Model answer PDF uploaded successfully.",
        modelAnswer: {
          id: attachment.id,
          filename: attachment.originalFilename,
          sizeBytes: attachment.sizeBytes,
        },
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("MODEL ANSWER UPLOAD FAILED:", error);

    if (uploadedPath) {
      await supabaseStorage.storage
        .from(ASSIGNMENT_MATERIAL_BUCKET)
        .remove([uploadedPath])
        .catch((cleanupError) => {
          console.error("MODEL ANSWER CLEANUP FAILED:", cleanupError);
        });
    }

    return errorResponse("Unable to upload model answer.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("MODEL ANSWER UPLOAD DB CLOSE FAILED:", error);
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
    return errorResponse("Only tutors can delete model answers.", 403);
  }

  const { assignmentId } = await params;
  const attachmentId =
    new URL(request.url).searchParams.get("attachmentId")?.trim() ?? "";

  if (
    !assignmentId?.trim() ||
    assignmentId.length > 128 ||
    !attachmentId ||
    attachmentId.length > 128
  ) {
    return errorResponse(
      "Valid assignment and attachment ids are required.",
      400,
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const access = await getAccess(db, assignmentId, user);

    if (
      "error" in access &&
      typeof access.error === "string" &&
      typeof access.status === "number"
    ) {
      return errorResponse(access.error, access.status);
    }

    const attachment = await db.orm.public.AssignmentAttachment
      .where({
        id: attachmentId,
        assignmentId,
        uploadedById: user.id,
        type: "RESOURCE",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .first();

    const attachmentPath = attachment?.storagePath;

    if (
      !attachment ||
      typeof attachmentPath !== "string" ||
      !isModelAnswerPath(attachmentPath, assignmentId, user.id)
    ) {
      return errorResponse("Model answer not found.", 404);
    }

    const { error: removeError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .remove([attachmentPath]);

    if (removeError) {
      console.error("MODEL ANSWER DELETE FAILED:", removeError.message);
      return errorResponse("Unable to delete PDF from storage.", 502);
    }

    await db.orm.public.AssignmentAttachment
      .where({
        id: attachment.id,
        assignmentId,
        uploadedById: user.id,
      })
      .delete();

    return NextResponse.json(
      {
        success: true,
        message: "Model answer deleted successfully.",
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("MODEL ANSWER DELETE FAILED:", error);
    return errorResponse("Unable to delete model answer.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("MODEL ANSWER DELETE DB CLOSE FAILED:", error);
    });
  }
}
