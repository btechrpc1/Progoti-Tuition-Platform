import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

type RouteContext = {
  params: Promise<{ assignmentId: string }>;
};

type TransactionClient = Parameters<
  Parameters<ReturnType<typeof createDb>["transaction"]>[0]
>[0];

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
  context: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can publish assignments.", 403);
  }

  const { assignmentId } = await context.params;

  if (!assignmentId?.trim()) {
    return errorResponse("Assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx: TransactionClient) => {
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
        return { kind: "NOT_FOUND" as const };
      }

      if (batch.status !== "ACTIVE") {
        return { kind: "INACTIVE_BATCH" as const };
      }

      if (assignment.status !== "DRAFT") {
        return { kind: "NOT_DRAFT" as const };
      }

      const attachments = await tx.orm.public.AssignmentAttachment
        .where({ assignmentId })
        .all();

      const questionPdfs = attachments.filter(
        (attachment) => attachment.type === "QUESTION_PDF",
      );

      const isPdfBased = questionPdfs.length > 0;

      const questions = await tx.orm.public.AssignmentQuestion
        .where({ assignmentId })
        .all();

      let totalMarks = Number(assignment.maxMarks);

      if (!isPdfBased) {
        if (questions.length === 0) {
          return { kind: "NO_QUESTIONS" as const };
        }

        totalMarks = questions.reduce(
          (sum, question) => sum + Number(question.marks),
          0,
        );

        if (totalMarks !== Number(assignment.maxMarks)) {
          return {
            kind: "MARKS_MISMATCH" as const,
            totalMarks,
            maxMarks: Number(assignment.maxMarks),
          };
        }

        for (const question of questions) {
          const options = await tx.orm.public.AssignmentQuestionOption
            .where({ questionId: question.id })
            .all();

          const type = String(question.type);

          if (type === "MCQ_SINGLE" || type === "MCQ_MULTIPLE") {
            if (options.length < 2 || options.length > 10) {
              return {
                kind: "INVALID_MCQ_OPTIONS" as const,
                questionId: question.id,
              };
            }

            const correctCount = options.filter(
              (option) => option.isCorrect === true,
            ).length;

            if (
              (type === "MCQ_SINGLE" && correctCount !== 1) ||
              (type === "MCQ_MULTIPLE" && correctCount < 1)
            ) {
              return {
                kind: "INVALID_MCQ_ANSWER" as const,
                questionId: question.id,
              };
            }
          } else if (options.length > 0) {
            return {
              kind: "UNEXPECTED_OPTIONS" as const,
              questionId: question.id,
            };
          }
        }

        const extractionJobs = await tx.orm.public.AssignmentExtractionJob
          .where({ assignmentId })
          .all();

        const pendingJob = extractionJobs.find(
          (job) => job.status !== "APPROVED",
        );

        if (pendingJob) {
          return {
            kind: "EXTRACTION_REVIEW_REQUIRED" as const,
            status: String(pendingJob.status),
          };
        }
      }

      await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .update({
          status: "PUBLISHED",
          updatedAt: Temporal.Now.instant(),
        });

      const published = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!published || published.status !== "PUBLISHED") {
        return { kind: "UPDATE_FAILED" as const };
      }

      return {
        kind: "PUBLISHED" as const,
        assignment: published,
        questionCount: isPdfBased ? 0 : questions.length,
        totalMarks,
        submissionMode: isPdfBased ? "PDF_UPLOAD" : "QUESTION_BASED",
      };
    });

    if (result.kind !== "PUBLISHED") {
      switch (result.kind) {
        case "NOT_FOUND":
          return errorResponse("Assignment not found.", 404);
        case "INACTIVE_BATCH":
          return errorResponse("Cannot publish an assignment in an inactive batch.", 400);
        case "NOT_DRAFT":
          return errorResponse("Only DRAFT assignments can be published.", 409);
        case "NO_QUESTIONS":
          return errorResponse("Add at least one question before publishing.", 400);
        case "MARKS_MISMATCH":
          return errorResponse(
            `Question marks total (${result.totalMarks}) must equal assignment maximum marks (${result.maxMarks}).`,
            400,
          );
        case "INVALID_MCQ_OPTIONS":
          return errorResponse(
            `MCQ question ${result.questionId} must have between 2 and 10 options.`,
            400,
          );
        case "INVALID_MCQ_ANSWER":
          return errorResponse(
            `MCQ question ${result.questionId} has an invalid correct-answer configuration.`,
            400,
          );
        case "UNEXPECTED_OPTIONS":
          return errorResponse(
            `Non-MCQ question ${result.questionId} cannot contain MCQ options.`,
            400,
          );
        case "EXTRACTION_REVIEW_REQUIRED":
          return errorResponse(
            `PDF extraction review is incomplete (status: ${result.status}).`,
            409,
          );
        case "UPDATE_FAILED":
          return errorResponse("Unable to confirm assignment publication.", 500);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Assignment published successfully.",
        assignment: result.assignment,
        questionCount: result.questionCount,
        totalMarks: result.totalMarks,
        submissionMode: result.submissionMode,
      },
      {
        status: 200,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT PUBLISH FAILED:", error);
    return errorResponse("Unable to publish assignment.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT PUBLISH DB CLOSE FAILED:", error);
    });
  }
}
