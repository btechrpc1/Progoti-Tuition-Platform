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
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "STUDENT") {
    return errorResponse(
      "Only students can submit examination attempts.",
      403,
    );
  }

  const { assignmentId, attemptId } = await params;

  if (
    !assignmentId?.trim() ||
    assignmentId.length > 128 ||
    !attemptId?.trim() ||
    attemptId.length > 128
  ) {
    return errorResponse(
      "Valid assignment and attempt ids are required.",
      400,
    );
  }

  const db = createDb();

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
        return {
          kind: "ATTEMPT_CLOSED" as const,
          status: attempt.status,
        };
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

      const pdfAttachments = await tx.orm.public.AssignmentAttachment
        .where({
          assignmentId,
          type: "QUESTION_PDF",
          bucket: ASSIGNMENT_MATERIAL_BUCKET,
        })
        .all();

      const isPdfBased = pdfAttachments.length > 0;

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

      const autoSubmitted = deadlinePassed || attemptExpired;

      const answerSheets = isPdfBased
        ? await tx.orm.public.AssignmentAnswerAttachment
            .where({
              attemptId,
              uploadedById: user.id,
              bucket: ASSIGNMENT_MATERIAL_BUCKET,
            })
            .all()
        : [];

      const hasUploadedAnswerSheet = answerSheets.length > 0;

      if (isPdfBased && !autoSubmitted && !hasUploadedAnswerSheet) {
        return { kind: "ANSWER_SHEET_REQUIRED" as const };
      }

      const finalStatus = autoSubmitted
        ? "AUTO_SUBMITTED"
        : "SUBMITTED";

      const updated = await tx.orm.public.AssignmentAttempt
        .where({
          id: attemptId,
          assignmentId,
          studentId: user.id,
          status: "IN_PROGRESS",
        })
        .select("id", "status", "submittedAt")
        .update({
          status: finalStatus,
          submittedAt: now,
          updatedAt: now,
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        return { kind: "CONCURRENT_SUBMIT" as const };
      }

      if (isPdfBased) {
        await tx.orm.public.AssignmentAttempt
          .where({ id: attemptId, assignmentId, studentId: user.id })
          .update({
            maxScore: Number(assignment.maxMarks),
            score: null,
            updatedAt: now,
          });

        return {
          kind: "OK" as const,
          status: finalStatus,
          submittedAt: now,
          autoSubmitted,
          hasUploadedAnswerSheet,
          pendingManualReviews: hasUploadedAnswerSheet ? 1 : 0,
          reviewPending: hasUploadedAnswerSheet,
        };
      }

      const grading = await gradeAssignmentAttempt(
        tx,
        attemptId,
        finalStatus,
        new Date(now.epochMilliseconds),
      );

      return {
        kind: "OK" as const,
        status: grading.status,
        submittedAt: now,
        autoSubmitted,
        pendingManualReviews: grading.pendingManualReviews,
        reviewPending: grading.pendingManualReviews > 0,
      };
    });

    switch (result.kind) {
      case "NOT_FOUND":
        return errorResponse("Published assignment not found.", 404);

      case "ATTEMPT_NOT_FOUND":
        return errorResponse("Examination attempt not found.", 404);

      case "ATTEMPT_CLOSED":
        return errorResponse(
          "This examination attempt has already been submitted or closed.",
          409,
        );

      case "UNAVAILABLE":
        return errorResponse("Assignment batch is unavailable.", 403);

      case "FORBIDDEN":
        return errorResponse(
          "Active batch enrollment is required.",
          403,
        );

      case "CONCURRENT_SUBMIT":
        return errorResponse(
          "This attempt was already submitted. Refresh to check its status.",
          409,
        );

      case "ANSWER_SHEET_REQUIRED":
        return errorResponse(
          "Upload at least one answer-sheet photo or PDF before submitting.",
          400,
        );
    }

    return NextResponse.json(
      {
        success: true,
        message: result.autoSubmitted
          ? "Examination time expired. Attempt was auto-submitted."
          : "Examination submitted successfully.",
        reviewPending: result.reviewPending,
        attempt: {
          id: attemptId,
          assignmentId,
          status: result.status,
          submittedAt: result.submittedAt,
        },
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("EXAMINATION SUBMISSION FAILED:", error);

    return errorResponse(
      "Unable to submit examination attempt.",
      500,
    );
  } finally {
    await db.close().catch((error) => {
      console.error("EXAM SUBMIT DB CLOSE FAILED:", error);
    });
  }
}
