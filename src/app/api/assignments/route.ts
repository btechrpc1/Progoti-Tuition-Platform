import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "TUTOR" && user.role !== "STUDENT") {
    return errorResponse("Only tutors and students can access assignments.", 403);
  }

  const url = new URL(request.url);
  const batchId = url.searchParams.get("batchId")?.trim() ?? "";

  if (!batchId) {
    return errorResponse("Batch id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const batch = await db.orm.public.Batch
      .where({ id: batchId })
      .first();

    if (!batch) {
      return errorResponse("Batch not found.", 404);
    }

    if (user.role === "TUTOR" && batch.tutorId !== user.id) {
      return errorResponse("You cannot access this batch.", 403);
    }

    if (user.role === "STUDENT") {
      if (batch.status !== "ACTIVE") {
        return errorResponse("Assignments are unavailable because this batch is archived.", 403);
      }

      const enrollment = await db.orm.public.BatchStudent
        .where({
          batchId,
          studentId: user.id,
          status: "ACTIVE",
        })
        .first();

      if (!enrollment) {
        return errorResponse("Active batch enrollment is required.", 403);
      }
    }

    const records = await db.orm.public.Assignment
      .where({ batchId })
      .all();

    const visibleAssignments =
      user.role === "STUDENT"
        ? records.filter((item) => item.status === "PUBLISHED")
        : records;

    const assignments = [];

    if (user.role === "STUDENT" && visibleAssignments.length > 0) {
      const assignmentIds = visibleAssignments.map((item) => item.id);

      const submissionRecords = await db.orm.public.AssignmentSubmission
        .where((submission) =>
          submission.assignmentId.in(assignmentIds),
        )
        .where({ studentId: user.id })
        .all();

      const submissionsByAssignmentId = new Map(
        submissionRecords.map((submission) => [
          submission.assignmentId,
          submission,
        ]),
      );

      const questionPaperAttachments = await db.orm.public.AssignmentAttachment
        .where((attachment) =>
          attachment.assignmentId.in(assignmentIds),
        )
        .where({
          type: "QUESTION_PDF",
          bucket: "assignment-materials",
        })
        .all();

      const pdfAssignmentIds = new Set(
        questionPaperAttachments.map((attachment) => attachment.assignmentId),
      );

      const questionPaperIdByAssignmentId = new Map(
        questionPaperAttachments.map((attachment) => [
          attachment.assignmentId,
          attachment.id,
        ]),
      );

      for (const item of visibleAssignments) {
        const submission = submissionsByAssignmentId.get(item.id);

        assignments.push({
          id: item.id,
          batchId: item.batchId,
          title: item.title,
          description: item.description,
          dueAt: item.dueAt,
          maxMarks: item.maxMarks,
          durationMinutes: item.durationMinutes,
          maxAttempts: item.maxAttempts,
          shuffleQuestions: item.shuffleQuestions,
          shuffleOptions: item.shuffleOptions,
          status: item.status,
          submissionMode: pdfAssignmentIds.has(item.id)
            ? "PDF_UPLOAD"
            : "QUESTION_BASED",
          hasQuestionPdf: pdfAssignmentIds.has(item.id),
          questionPaperAttachmentId:
            questionPaperIdByAssignmentId.get(item.id) ?? null,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          submission: submission
            ? {
                id: submission.id,
                answerText: submission.answerText,
                submittedAt: submission.submittedAt,
                marksAwarded: submission.marksAwarded,
                feedback: submission.feedback,
                reviewedAt: submission.reviewedAt,
              }
            : null,
        });
      }
    } else {
      assignments.push(...visibleAssignments);
    }

    return NextResponse.json({
      success: true,
      batch: {
        id: batch.id,
        name: batch.name,
        subject: batch.subject,
      },
      count: assignments.length,
      assignments,
    });
  } catch (error) {
    console.error("ASSIGNMENTS GET FAILED:", error);
    return errorResponse("Unable to load assignments.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENTS GET DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can create assignments.", 403);
  }

  let body: {
    batchId?: unknown;
    title?: unknown;
    description?: unknown;
    dueAt?: unknown;
    maxMarks?: unknown;
    durationMinutes?: unknown;
    maxAttempts?: unknown;
    shuffleQuestions?: unknown;
    shuffleOptions?: unknown;
  };

  try {
    const parsed: unknown = await request.json();

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return errorResponse("Request body must be a JSON object.", 400);
    }

    body = parsed as typeof body;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const batchId = String(body.batchId ?? "").trim();
  const title = String(body.title ?? "").trim();
  const descriptionText = String(body.description ?? "").trim();
  const description = descriptionText || null;

  if (!batchId) {
    return errorResponse("Batch id is required.", 400);
  }

  if (!title) {
    return errorResponse("Assignment title is required.", 400);
  }

  if (title.length > 160) {
    return errorResponse("Assignment title must be 160 characters or fewer.", 400);
  }

  if (description && description.length > 10000) {
    return errorResponse("Description must be 10000 characters or fewer.", 400);
  }

  const maxMarks =
    body.maxMarks === undefined || body.maxMarks === null
      ? 100
      : body.maxMarks;

  if (
    typeof maxMarks !== "number" ||
    !Number.isInteger(maxMarks) ||
    maxMarks < 1 ||
    maxMarks > 100000
  ) {
    return errorResponse("maxMarks must be a positive integer up to 100000.", 400);
  }


  const durationMinutes =
    body.durationMinutes === undefined ||
    body.durationMinutes === null ||
    body.durationMinutes === ""
      ? null
      : body.durationMinutes;

  if (
    durationMinutes !== null &&
    (typeof durationMinutes !== "number" ||
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 1 ||
      durationMinutes > 1440)
  ) {
    return errorResponse(
      "durationMinutes must be null or an integer between 1 and 1440.",
      400
    );
  }

  const maxAttempts =
    body.maxAttempts === undefined ? 1 : body.maxAttempts;

  if (
    typeof maxAttempts !== "number" ||
    !Number.isInteger(maxAttempts) ||
    maxAttempts < 1 ||
    maxAttempts > 10
  ) {
    return errorResponse("maxAttempts must be an integer between 1 and 10.", 400);
  }

  const shuffleQuestions =
    body.shuffleQuestions === undefined ? false : body.shuffleQuestions;

  const shuffleOptions =
    body.shuffleOptions === undefined ? false : body.shuffleOptions;

  if (
    typeof shuffleQuestions !== "boolean" ||
    typeof shuffleOptions !== "boolean"
  ) {
    return errorResponse(
      "shuffleQuestions and shuffleOptions must be boolean values.",
      400
    );
  }

  let dueAt: Temporal.Instant | null = null;

  if (body.dueAt !== undefined && body.dueAt !== null && body.dueAt !== "") {
    if (typeof body.dueAt !== "string") {
      return errorResponse("dueAt must be an ISO date-time string.", 400);
    }

    try {
      dueAt = Temporal.Instant.from(body.dueAt);
    } catch {
      return errorResponse(
        "Invalid dueAt. Provide an ISO date-time with timezone, for example 2026-11-01T18:30:00Z.",
        400
      );
    }
  }

  const db = createDb();

  try {
    await db.connect();

    const batch = await db.orm.public.Batch
      .where({
        id: batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return errorResponse("Batch not found or not owned by this tutor.", 404);
    }

    if (batch.status === "ARCHIVED") {
      return errorResponse("Cannot create assignments in an archived batch.", 400);
    }

    const assignment = await db.orm.public.Assignment.create({
      batchId,
      title,
      description,
      dueAt,
      maxMarks,
      durationMinutes,
      maxAttempts,
      shuffleQuestions,
      shuffleOptions,
      status: "DRAFT",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Assignment created successfully.",
        assignment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ASSIGNMENTS POST FAILED:", error);
    return errorResponse("Unable to create assignment.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENTS POST DB CLOSE FAILED:", error);
    });
  }
}
