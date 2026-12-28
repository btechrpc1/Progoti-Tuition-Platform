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

const QUESTION_PAPER_ROOT = "assignment-question-papers";
const MAX_PDF_PAGES = 50;
const MAX_EXTRACTED_TEXT_LENGTH = 1_000_000;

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
    : `${cleaned || "question-paper"}.pdf`;
}

async function extractPdfText(bytes: Uint8Array) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
  });

  try {
    const document = await loadingTask.promise;

    if (document.numPages > MAX_PDF_PAGES) {
      throw new Error(
        `PDF contains ${document.numPages} pages. Maximum supported pages: ${MAX_PDF_PAGES}.`,
      );
    }

    const pages: string[] = [];

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .filter(Boolean)
        .join(" ");

      pages.push(pageText);

      if (pages.join("\n\n").length > MAX_EXTRACTED_TEXT_LENGTH) {
        throw new Error("Extracted PDF text exceeds the supported size limit.");
      }

      page.cleanup();
    }

    return {
      pageCount: document.numPages,
      text: pages.join("\n\n").trim(),
    };
  } finally {
    await loadingTask.destroy();
  }
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can access question papers.", 403);
  }

  const { assignmentId } = await params;
  if (!assignmentId?.trim() || assignmentId.length > 128) {
    return errorResponse("A valid assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment) return errorResponse("Assignment not found.", 404);

    const batch = await db.orm.public.Batch
      .where({ id: assignment.batchId })
      .first();

    if (!batch || batch.tutorId !== user.id) {
      return errorResponse("You cannot access this assignment.", 403);
    }

    const attachments = await db.orm.public.AssignmentAttachment
      .where({
        assignmentId,
        uploadedById: user.id,
        type: "QUESTION_PDF",
        bucket: ASSIGNMENT_MATERIAL_BUCKET,
      })
      .all();

    const papers = [];

    for (const attachment of attachments) {
      const expectedPrefix =
        `${QUESTION_PAPER_ROOT}/${assignmentId}/${user.id}/`;

      if (
        typeof attachment.storagePath !== "string" ||
        !attachment.storagePath.startsWith(expectedPrefix)
      ) continue;

      const job = await db.orm.public.AssignmentExtractionJob
        .where({ attachmentId: attachment.id, assignmentId })
        .first();

      papers.push({
        id: attachment.id,
        filename: attachment.originalFilename,
        sizeBytes: attachment.sizeBytes,
        createdAt: attachment.createdAt,
        extraction: job
          ? {
              status: job.status,
              extractedText: job.extractedText,
              errorMessage: job.errorMessage,
              reviewedAt: job.reviewedAt,
            }
          : null,
      });
    }

    return NextResponse.json(
      { success: true, papers },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION PAPER GET FAILED:", error);
    return errorResponse("Unable to load question papers.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("QUESTION PAPER DB CLOSE FAILED:", error);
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
    return errorResponse("Only tutors can upload question papers.", 403);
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
    return errorResponse("A question paper PDF is required.", 400);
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
  let createdAttachmentId: string | null = null;

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment) return errorResponse("Assignment not found.", 404);

    const batch = await db.orm.public.Batch
      .where({ id: assignment.batchId })
      .first();

    if (!batch || batch.status !== "ACTIVE") {
      return errorResponse("Assignment is unavailable.", 404);
    }

    if (batch.tutorId !== user.id) {
      return errorResponse("You cannot access this assignment.", 403);
    }

    if (assignment.status !== "DRAFT") {
      return errorResponse(
        "Question papers can only be uploaded to draft assignments.",
        409,
      );
    }

    const storagePath =
      `${QUESTION_PAPER_ROOT}/${assignmentId}/${user.id}/${randomUUID()}.pdf`;

    const { error: uploadError } = await supabaseStorage.storage
      .from(ASSIGNMENT_MATERIAL_BUCKET)
      .upload(storagePath, Buffer.from(bytes), {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("QUESTION PAPER STORAGE UPLOAD FAILED:", uploadError.message);
      return errorResponse("Question paper storage upload failed.", 502);
    }

    uploadedPath = storagePath;

    const attachmentId = randomUUID();
    const attachment = await db.orm.public.AssignmentAttachment.create({
      id: attachmentId,
      assignmentId,
      uploadedById: user.id,
      questionId: null,
      type: "QUESTION_PDF",
      bucket: ASSIGNMENT_MATERIAL_BUCKET,
      storagePath,
      originalFilename: safeFilename(file.name),
      mimeType: "application/pdf",
      sizeBytes: file.size,
      createdAt: Temporal.Now.instant(),
    });

    createdAttachmentId = attachmentId;

    let extractionStatus:
      | "NEEDS_REVIEW"
      | "FAILED" = "NEEDS_REVIEW";
    let extractedText: string | null = null;
    let errorMessage: string | null = null;
    let pageCount = 0;

    try {
      const extraction = await extractPdfText(bytes);
      pageCount = extraction.pageCount;

      if (!extraction.text.trim()) {
        throw new Error(
          "No selectable text was found. Scanned PDFs require OCR, which is not supported yet.",
        );
      }

      extractedText = extraction.text;
    } catch (error) {
      extractionStatus = "FAILED";
      errorMessage =
        error instanceof Error
          ? error.message.slice(0, 1000)
          : "PDF text extraction failed.";
    }

    const job = await db.orm.public.AssignmentExtractionJob.create({
      id: randomUUID(),
      assignmentId,
      attachmentId: attachment.id,
      status: extractionStatus,
      extractedText,
      errorMessage,
      reviewedById: null,
      reviewedAt: null,
      createdAt: Temporal.Now.instant(),
      updatedAt: Temporal.Now.instant(),
    });

    uploadedPath = null;

    return NextResponse.json(
      {
        success: true,
        message:
          extractionStatus === "NEEDS_REVIEW"
            ? "Question paper uploaded. Extracted text is ready for teacher review."
            : "Question paper uploaded, but text extraction needs attention.",
        paper: {
          id: attachment.id,
          filename: attachment.originalFilename,
          sizeBytes: attachment.sizeBytes,
          pageCount,
          extraction: {
            status: job.status,
            extractedText: job.extractedText,
            errorMessage: job.errorMessage,
          },
        },
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("QUESTION PAPER UPLOAD FAILED:", error);

    if (uploadedPath) {
      try {
        if (createdAttachmentId) {
          await db.transaction(async (tx) => {
            await tx.orm.public.AssignmentExtractionJob
              .where({
                attachmentId: createdAttachmentId,
                assignmentId,
              })
              .delete();

            await tx.orm.public.AssignmentAttachment
              .where({
                id: createdAttachmentId,
                assignmentId,
                uploadedById: user.id,
                type: "QUESTION_PDF",
              })
              .delete();
          });
        }

        const { error: cleanupError } = await supabaseStorage.storage
          .from(ASSIGNMENT_MATERIAL_BUCKET)
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("QUESTION PAPER STORAGE CLEANUP FAILED:", cleanupError.message);
        }
      } catch (cleanupError) {
        console.error("QUESTION PAPER DB/STORAGE CLEANUP FAILED:", cleanupError);
      }
    }

    return errorResponse("Unable to upload or process the question paper.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("QUESTION PAPER DB CLOSE FAILED:", error);
    });
  }
}
