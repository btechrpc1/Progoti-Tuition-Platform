import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import { gradeAssignmentAttempt } from "@/lib/assignment-grading";
import { ASSIGNMENT_MATERIAL_BUCKET } from "@/lib/supabase-storage";

type RouteContext = {
  params: Promise<{
    assignmentId: string;
    attemptId: string;
  }>;
};

const MANUAL_TYPES = new Set([
  "SHORT_ANSWER",
  "LONG_ANSWER",
  "NUMERICAL",
  "IMAGE_BASED",
]);

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function POST(
  request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can evaluate examination answers.", 403);
  }

  const { assignmentId, attemptId } = await params;

  if (
    !assignmentId?.trim() ||
    assignmentId.length > 128 ||
    !attemptId?.trim() ||
    attemptId.length > 128
  ) {
    return errorResponse("Valid assignment and attempt ids are required.", 400);
  }

  let body: {
    answerId?: unknown;
    marksAwarded?: unknown;
    feedback?: unknown;
  };

  try {
    const parsed: unknown = await request.json();

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return errorResponse("Request body must be a JSON object.", 400);
    }

    body = parsed as typeof body;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const answerId =
    typeof body.answerId === "string" ? body.answerId.trim() : "";

  if (answerId.length > 128) {
    return errorResponse("Invalid answer id.", 400);
  }

  const marksAwarded = body.marksAwarded;

  if (
    typeof marksAwarded !== "number" ||
    !Number.isInteger(marksAwarded) ||
    marksAwarded < 0
  ) {
    return errorResponse("marksAwarded must be a non-negative integer.", 400);
  }

  if (
    body.feedback !== undefined &&
    body.feedback !== null &&
    typeof body.feedback !== "string"
  ) {
    return errorResponse("feedback must be a string or null.", 400);
  }

  const feedback =
    typeof body.feedback === "string"
      ? body.feedback.trim() || null
      : null;

  if (feedback && feedback.length > 5000) {
    return errorResponse("Feedback must be 5000 characters or fewer.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const assignment = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!assignment) {
        return { kind: "NOT_FOUND" as const };
      }

      const batch = await tx.orm.public.Batch
        .where({
          id: assignment.batchId,
          tutorId: user.id,
        })
        .first();

      if (!batch) {
        return { kind: "FORBIDDEN" as const };
      }

      if (batch.status !== "ACTIVE") {
        return { kind: "UNAVAILABLE" as const };
      }

      const attempt = await tx.orm.public.AssignmentAttempt
        .where({ id: attemptId, assignmentId })
        .first();

      if (!attempt) {
        return { kind: "ATTEMPT_NOT_FOUND" as const };
      }

      if (
        attempt.status !== "SUBMITTED" &&
        attempt.status !== "AUTO_SUBMITTED"
      ) {
        return { kind: "ATTEMPT_NOT_READY" as const };
      }

      const pdfAttachments = await tx.orm.public.AssignmentAttachment
        .where({
          assignmentId,
          type: "QUESTION_PDF",
          bucket: ASSIGNMENT_MATERIAL_BUCKET,
        })
        .all();

      const isPdfBased = pdfAttachments.length > 0;

      if (isPdfBased) {
        const answerSheets = await tx.orm.public.AssignmentAnswerAttachment
          .where({
            attemptId,
            uploadedById: attempt.studentId,
            bucket: ASSIGNMENT_MATERIAL_BUCKET,
          })
          .all();

        if (answerSheets.length === 0) {
          return { kind: "EMPTY_ANSWER_SHEET" as const };
        }

        const maxMarks = Number(assignment.maxMarks);
        if (!Number.isInteger(maxMarks) || maxMarks < 1) {
          throw new Error("Invalid assignment maximum marks.");
        }

        if (marksAwarded > maxMarks) {
          return { kind: "MARKS_EXCEEDED" as const, maxMarks };
        }

        const now = Temporal.Now.instant();

        await tx.orm.public.AssignmentAttempt
          .where({ id: attemptId, assignmentId })
          .update({
            status: "EVALUATED",
            score: marksAwarded,
            maxScore: maxMarks,
            feedback,
            updatedAt: now,
          });

        return {
          kind: "PDF_EVALUATED" as const,
          score: marksAwarded,
          maxScore: maxMarks,
          feedback,
        };
      }

      if (!answerId) {
        return { kind: "ANSWER_ID_REQUIRED" as const };
      }

      const answer = await tx.orm.public.AssignmentAnswer
        .where({ id: answerId, attemptId })
        .first();

      if (!answer) {
        return { kind: "ANSWER_NOT_FOUND" as const };
      }

      if (typeof answer.attemptQuestionId !== "string") {
        throw new Error("Invalid answer question reference.");
      }

      const question = await tx.orm.public.AssignmentAttemptQuestion
        .where({
          id: answer.attemptQuestionId,
          attemptId,
        })
        .first();

      if (!question) {
        return { kind: "QUESTION_NOT_FOUND" as const };
      }

      if (
        typeof question.typeSnapshot !== "string" ||
        !MANUAL_TYPES.has(question.typeSnapshot)
      ) {
        return { kind: "NOT_MANUAL" as const };
      }

      const answerSheets = await tx.orm.public.AssignmentAnswerAttachment
        .where({
          attemptId,
          uploadedById: attempt.studentId,
          bucket: ASSIGNMENT_MATERIAL_BUCKET,
        })
        .all();

      const hasUploadedAnswerSheet = answerSheets.length > 0;

      if (
        (typeof answer.answerText !== "string" ||
          !answer.answerText.trim()) &&
        !hasUploadedAnswerSheet
      ) {
        return { kind: "EMPTY_ANSWER" as const };
      }

      if (
        typeof question.marksSnapshot !== "number" ||
        !Number.isInteger(question.marksSnapshot) ||
        question.marksSnapshot < 1
      ) {
        throw new Error("Invalid question maximum marks.");
      }

      if (marksAwarded > question.marksSnapshot) {
        return {
          kind: "MARKS_EXCEEDED" as const,
          maxMarks: question.marksSnapshot,
        };
      }

      const now = Temporal.Now.instant();

      await tx.orm.public.AssignmentAnswer
        .where({ id: answerId, attemptId })
        .update({
          marksAwarded,
          isCorrect: marksAwarded === question.marksSnapshot,
          feedback,
          updatedAt: now,
        });

      const grading = await gradeAssignmentAttempt(
        tx,
        attemptId,
        attempt.status,
        new Date(now.epochMilliseconds),
      );

      return {
        kind: "OK" as const,
        grading,
      };
    });

    switch (result.kind) {
      case "NOT_FOUND":
        return errorResponse("Assignment not found.", 404);
      case "FORBIDDEN":
        return errorResponse("You cannot evaluate this assignment.", 403);
      case "UNAVAILABLE":
        return errorResponse("Assignment batch is unavailable.", 403);
      case "ATTEMPT_NOT_FOUND":
        return errorResponse("Examination attempt not found.", 404);
      case "ATTEMPT_NOT_READY":
        return errorResponse("Only submitted attempts can be evaluated.", 409);
      case "PDF_EVALUATED":
        return NextResponse.json(
          {
            success: true,
            message: "PDF submission evaluated successfully.",
            attempt: {
              id: attemptId,
              status: "EVALUATED",
              score: result.score,
              maxScore: result.maxScore,
              feedback: result.feedback,
              pendingManualReviews: 0,
            },
          },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      case "ANSWER_ID_REQUIRED":
        return errorResponse("A valid answer id is required for question-based evaluation.", 400);
      case "EMPTY_ANSWER_SHEET":
        return errorResponse("The student must upload an answer sheet before evaluation.", 400);
      case "ANSWER_NOT_FOUND":
        return errorResponse("Answer not found for this attempt.", 404);
      case "QUESTION_NOT_FOUND":
        return errorResponse("Attempt question not found.", 404);
      case "NOT_MANUAL":
        return errorResponse("Only written and manual questions can be evaluated here.", 400);
      case "EMPTY_ANSWER":
        return errorResponse("This question has no written answer to evaluate.", 400);
      case "MARKS_EXCEEDED":
        return errorResponse(
          `Marks cannot exceed ${result.maxMarks} for this question.`,
          400,
        );
    }

    return NextResponse.json(
      {
        success: true,
        message: result.grading.pendingManualReviews === 0
          ? "Answer evaluated. Examination grading is complete."
          : "Answer evaluated. Other manual reviews are still pending.",
        attempt: {
          id: attemptId,
          status: result.grading.status,
          score: result.grading.score,
          maxScore: result.grading.maxScore,
          pendingManualReviews: result.grading.pendingManualReviews,
        },
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("EXAMINATION ANSWER EVALUATION FAILED:", error);
    return errorResponse("Unable to evaluate examination answer.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("EXAM EVALUATION DB CLOSE FAILED:", error);
    });
  }
}
