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

const ANSWER_SHEET_ROOT = "assignment-answer-sheets";
const MAX_ATTACHMENTS_PER_ATTEMPT = 10;
const SIGNED_URL_TTL_SECONDS = 10 * 60;

type RouteContext = {
  params: Promise<{
    assignmentId: string;
    attemptId: string;
  }>;
};

const ALLOWED_FILES = {
  "application/pdf": {
    extension: "pdf",
    filenameExtension: ".pdf",
  },
  "image/jpeg": {
    extension: "jpg",
    filenameExtension: ".jpg",
  },
  "image/png": {
    extension: "png",
    filenameExtension: ".png",
  },
  "image/webp": {
    extension: "webp",
    filenameExtension: ".webp",
  },
} as const;

type AllowedMimeType = keyof typeof ALLOWED_FILES;

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

function isAllowedMimeType(value: string): value is AllowedMimeType {
  return Object.prototype.hasOwnProperty.call(ALLOWED_FILES, value);
}

function validFileSignature(
  bytes: Uint8Array,
  mimeType: AllowedMimeType,
) {
  if (mimeType === "application/pdf") {
    return Buffer.from(bytes.subarray(0, 5)).toString() === "%PDF-";
  }

  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      Buffer.from(bytes.subarray(0, 4)).toString() === "RIFF" &&
      Buffer.from(bytes.subarray(8, 12)).toString() === "WEBP"
    );
  }

  return false;
}

function safeFilename(value: string, mimeType: AllowedMimeType) {
  const cleaned = value
    .replace(/[\\/]/g, "_")
    .replace(/[^\p{L}\p{N}._ -]/gu, "_")
    .trim()
    .slice(0, 160);

  const extension = ALLOWED_FILES[mimeType].filenameExtension;
  const withoutExtension = cleaned.replace(/\.[^.]*$/, "");

  return `${withoutExtension || "answer-sheet"}${extension}`;
}

function validIds(assignmentId: string, attemptId: string) {
  return (
    Boolean(assignmentId?.trim()) &&
    assignmentId.length <= 128 &&
    Boolean(attemptId?.trim()) &&
    attemptId.length <= 128
  );
}

async function getAuthorizedAttempt(
  assignmentId: string,
  attemptId: string,
  user: { id: string; role: string },
) {
  const db = createDb();
  await db.connect();

  try {
    const result = await db.transaction(async (tx) => {
      const assignment = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!assignment || assignment.status !== "PUBLISHED") {
        return { kind: "NOT_FOUND" as const };
      }

      const batch = await tx.orm.public.Batch
        .where({ id: assignment.batchId })
        .first();

      if (!batch || batch.status !== "ACTIVE") {
        return { kind: "UNAVAILABLE" as const };
      }

      const attempt = await tx.orm.public.AssignmentAttempt
        .where({ id: attemptId, assignmentId })
        .first();

      if (!attempt) {
        return { kind: "ATTEMPT_NOT_FOUND" as const };
      }

      if (user.role === "STUDENT") {
        if (attempt.studentId !== user.id) {
          return { kind: "FORBIDDEN" as const };
        }

        const enrollment = await tx.orm.public.BatchStudent
          .where({
            batchId: assignment.batchId,
            studentId: user.id,
            status: "ACTIVE",
          })
          .first();

        if (!enrollment) {
          return { kind: "FORBIDDEN" as const };
        }
      } else if (user.role === "TUTOR") {
        if (batch.tutorId !== user.id) {
          return { kind: "FORBIDDEN" as const };
        }
      } else {
        return { kind: "FORBIDDEN" as const };
      }

      return {
        kind: "OK" as const,
        assignment,
        attempt,
      };
    });

    return result;
  } finally {
    await db.close().catch((error) => {
      console.error("ANSWER ATTACHMENT DB CLOSE FAILED:", error);
    });
  }
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  const { assignmentId, attemptId } = await params;

  if (!validIds(assignmentId, attemptId)) {
    return errorResponse("Valid assignment and attempt ids are required.", 400);
  }

  try {
    const access = await getAuthorizedAttempt(
      assignmentId,
      attemptId,
      user,
    );

    if (access.kind === "NOT_FOUND") {
      return errorResponse("Published assignment not found.", 404);
    }

    if (access.kind === "ATTEMPT_NOT_FOUND") {
      return errorResponse("Examination attempt not found.", 404);
    }

    if (access.kind === "UNAVAILABLE") {
      return errorResponse("Assignment batch is unavailable.", 403);
    }

    if (access.kind === "FORBIDDEN") {
      return errorResponse("You cannot access these answer sheets.", 403);
    }

    const db = createDb();
    await db.connect();

    try {
      const attachments = await db.orm.public.AssignmentAnswerAttachment
        .where({
          attemptId,
          uploadedById: access.attempt.studentId,
          bucket: ASSIGNMENT_MATERIAL_BUCKET,
        })
        .all();

      const expectedPrefix =
        `${ANSWER_SHEET_ROOT}/${assignmentId}/${attemptId}/${access.attempt.studentId}/`;

      const sheets = [];

      for (const attachment of attachments) {
        if (
          typeof attachment.storagePath !== "string" ||
          !attachment.storagePath.startsWith(expectedPrefix)
        ) {
          continue;
        }

        const { data, error } = await supabaseStorage.storage
          .from(ASSIGNMENT_MATERIAL_BUCKET)
          .createSignedUrl(
            attachment.storagePath,
            SIGNED_URL_TTL_SECONDS,
          );

        if (error || !data?.signedUrl) {
          console.error(
            "ANSWER SHEET SIGNED URL FAILED:",
            error?.message,
          );
          continue;
        }

        sheets.push({
          id: attachment.id,
          filename: attachment.originalFilename,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          createdAt: attachment.createdAt,
          url: data.signedUrl,
          urlExpiresInSeconds: SIGNED_URL_TTL_SECONDS,
        });
      }

      return NextResponse.json(
        { success: true, sheets },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    } finally {
      await db.close().catch((error) => {
        console.error("ANSWER SHEET LIST DB CLOSE FAILED:", error);
      });
    }
  } catch (error) {
    console.error("ANSWER SHEET FETCH FAILED:", error);
    return errorResponse("Unable to retrieve answer sheets.", 500);
  }
}

export async function POST(
  request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "STUDENT") {
    return errorResponse("Only students can upload examination answer sheets.", 403);
  }

  const { assignmentId, attemptId } = await params;

  if (!validIds(assignmentId, attemptId)) {
    return errorResponse("Valid assignment and attempt ids are required.", 400);
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return errorResponse("Invalid multipart form data.", 400);
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return errorResponse("An answer sheet PDF or image is required.", 400);
  }

  if (
    file.size < 1 ||
    file.size > ASSIGNMENT_MATERIAL_MAX_FILE_SIZE
  ) {
    return errorResponse("Each file must be between 1 byte and 10 MB.", 400);
  }

  if (!isAllowedMimeType(file.type)) {
    return errorResponse("Only PDF, JPEG, PNG and WebP files are allowed.", 400);
  }

  let bytes: Uint8Array;

  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return errorResponse("Unable to read the uploaded answer sheet.", 400);
  }

  if (!validFileSignature(bytes, file.type)) {
    return errorResponse("File contents do not match the declared file type.", 400);
  }

  const db = createDb();
  let uploadedPath: string | null = null;

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const assignment = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!assignment || assignment.status !== "PUBLISHED") {
        return { kind: "NOT_FOUND" as const };
      }

      const attempt = await tx.orm.public.AssignmentAttempt
        .where({
          id: attemptId,
          assignmentId,
          studentId: user.id,
        })
        .first();

      if (!attempt) {
        return { kind: "ATTEMPT_NOT_FOUND" as const };
      }

      if (attempt.status !== "IN_PROGRESS") {
        return { kind: "ATTEMPT_CLOSED" as const };
      }

      const now = Temporal.Now.instant();

      const deadlinePassed =
        assignment.dueAt != null &&
        Temporal.Instant.compare(
          Temporal.Instant.from(String(assignment.dueAt)),
          now,
        ) <= 0;

      const attemptExpired =
        attempt.expiresAt != null &&
        Temporal.Instant.compare(
          Temporal.Instant.from(String(attempt.expiresAt)),
          now,
        ) <= 0;

      if (deadlinePassed || attemptExpired) {
        return { kind: "EXPIRED" as const };
      }

      const batch = await tx.orm.public.Batch
        .where({ id: assignment.batchId })
        .first();

      if (!batch || batch.status !== "ACTIVE") {
        return { kind: "UNAVAILABLE" as const };
      }

      const enrollment = await tx.orm.public.BatchStudent
        .where({
          batchId: assignment.batchId,
          studentId: user.id,
          status: "ACTIVE",
        })
        .first();

      if (!enrollment) {
        return { kind: "FORBIDDEN" as const };
      }

      const existing = await tx.orm.public.AssignmentAnswerAttachment
        .where({
          attemptId,
          uploadedById: user.id,
        })
        .all();

      if (existing.length >= MAX_ATTACHMENTS_PER_ATTEMPT) {
        return { kind: "LIMIT_REACHED" as const };
      }

      return { kind: "OK" as const };
    });

    switch (result.kind) {
      case "NOT_FOUND":
        return errorResponse("Published assignment not found.", 404);
      case "ATTEMPT_NOT_FOUND":
        return errorResponse("Examination attempt not found.", 404);
      case "ATTEMPT_CLOSED":
        return errorResponse("This examination attempt is already closed.", 409);
      case "EXPIRED":
        return errorResponse("The examination deadline has passed.", 409);
      case "UNAVAILABLE":
        return errorResponse("Assignment batch is unavailable.", 403);
      case "FORBIDDEN":
        return errorResponse("Active batch enrollment is required.", 403);
      case "LIMIT_REACHED":
        return errorResponse(
          `You can upload a maximum of ${MAX_ATTACHMENTS_PER_ATTEMPT} files per attempt.`,
          409,
        );
    }

    const extension = ALLOWED_FILES[file.type].extension;
    const storagePath =
      `${ANSWER_SHEET_ROOT}/${assignmentId}/${attemptId}/${user.id}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .upload(storagePath, Buffer.from(bytes), {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("ANSWER SHEET STORAGE UPLOAD FAILED:", uploadError.message);
      return errorResponse("Answer sheet storage upload failed.", 502);
    }

    uploadedPath = storagePath;

    const finalResult = await db.transaction(async (tx) => {
      const assignment = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!assignment || assignment.status !== "PUBLISHED") {
        return { kind: "NOT_FOUND" as const };
      }

      const attempt = await tx.orm.public.AssignmentAttempt
        .where({
          id: attemptId,
          assignmentId,
          studentId: user.id,
        })
        .first();

      if (!attempt) {
        return { kind: "ATTEMPT_NOT_FOUND" as const };
      }

      // Serialize concurrent uploads for this attempt by locking its row.
      await tx.orm.public.AssignmentAttempt
        .where({ id: attemptId })
        .update({
          updatedAt: Temporal.Now.instant(),
        });

      const currentAttempt = await tx.orm.public.AssignmentAttempt
        .where({
          id: attemptId,
          assignmentId,
          studentId: user.id,
        })
        .first();

      if (!currentAttempt) {
        return { kind: "ATTEMPT_NOT_FOUND" as const };
      }

      if (currentAttempt.status !== "IN_PROGRESS") {
        return { kind: "ATTEMPT_CLOSED" as const };
      }

      const now = Temporal.Now.instant();

      const deadlinePassed =
        assignment.dueAt != null &&
        Temporal.Instant.compare(
          Temporal.Instant.from(String(assignment.dueAt)),
          now,
        ) <= 0;

      const attemptExpired =
        currentAttempt.expiresAt != null &&
        Temporal.Instant.compare(
          Temporal.Instant.from(String(currentAttempt.expiresAt)),
          now,
        ) <= 0;

      if (deadlinePassed || attemptExpired) {
        return { kind: "EXPIRED" as const };
      }

      const batch = await tx.orm.public.Batch
        .where({ id: assignment.batchId })
        .first();

      if (!batch || batch.status !== "ACTIVE") {
        return { kind: "UNAVAILABLE" as const };
      }

      const enrollment = await tx.orm.public.BatchStudent
        .where({
          batchId: assignment.batchId,
          studentId: user.id,
          status: "ACTIVE",
        })
        .first();

      if (!enrollment) {
        return { kind: "FORBIDDEN" as const };
      }

      const existing = await tx.orm.public.AssignmentAnswerAttachment
        .where({
          attemptId,
          uploadedById: user.id,
        })
        .all();

      if (existing.length >= MAX_ATTACHMENTS_PER_ATTEMPT) {
        return { kind: "LIMIT_REACHED" as const };
      }

      const attachment = await tx.orm.public.AssignmentAnswerAttachment.create({
        id: randomUUID(),
        attemptId,
        answerId: null,
        uploadedById: user.id,
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
        storagePath,
        originalFilename: safeFilename(file.name, file.type as AllowedMimeType),
        mimeType: file.type,
        sizeBytes: file.size,
        createdAt: Temporal.Now.instant(),
      });

      return { kind: "OK" as const, attachment };
    });

    if (finalResult.kind !== "OK") {
      const { error: cleanupError } = await supabaseStorage.storage
        .from(ASSIGNMENT_MATERIAL_BUCKET)
        .remove([storagePath]);

      uploadedPath = null;

      if (cleanupError) {
        console.error("ANSWER SHEET STORAGE CLEANUP FAILED:", cleanupError.message);
      }

      switch (finalResult.kind) {
        case "NOT_FOUND":
          return errorResponse("Published assignment not found.", 404);
        case "ATTEMPT_NOT_FOUND":
          return errorResponse("Examination attempt not found.", 404);
        case "ATTEMPT_CLOSED":
          return errorResponse("This examination attempt is already closed.", 409);
        case "EXPIRED":
          return errorResponse("The examination deadline has passed.", 409);
        case "UNAVAILABLE":
          return errorResponse("Assignment batch is unavailable.", 403);
        case "FORBIDDEN":
          return errorResponse("Active batch enrollment is required.", 403);
        case "LIMIT_REACHED":
          return errorResponse(
            `You can upload a maximum of ${MAX_ATTACHMENTS_PER_ATTEMPT} files per attempt.`,
            409,
          );
      }
    }

    const attachment = finalResult.attachment;
    uploadedPath = null;

    return NextResponse.json(
      {
        success: true,
        message: "Answer sheet uploaded successfully.",
        sheet: {
          id: attachment.id,
          filename: attachment.originalFilename,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          createdAt: attachment.createdAt,
        },
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ANSWER SHEET UPLOAD FAILED:", error);

    if (uploadedPath) {
      const { error: cleanupError } = await supabaseStorage.storage
        .from(ASSIGNMENT_MATERIAL_BUCKET)
        .remove([uploadedPath]);

      if (cleanupError) {
        console.error("ANSWER SHEET STORAGE CLEANUP FAILED:", cleanupError.message);
      }
    }

    return errorResponse("Unable to upload the examination answer sheet.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ANSWER SHEET DB CLOSE FAILED:", error);
    });
  }
}
