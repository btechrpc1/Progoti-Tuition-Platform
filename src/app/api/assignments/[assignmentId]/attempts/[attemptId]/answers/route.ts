import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import { gradeAssignmentAttempt } from "@/lib/assignment-grading";

type RouteContext = {
  params: Promise<{
    assignmentId: string;
    attemptId: string;
  }>;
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

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "STUDENT") {
    return errorResponse("Only students can view examination answers.", 403);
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

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx: TransactionClient) => {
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

      const answers = await tx.orm.public.AssignmentAnswer
        .where({ attemptId })
        .all();

      const questions = await tx.orm.public.AssignmentAttemptQuestion
        .where({ attemptId })
        .all();

      const questionIds = new Set(questions.map((question) => question.id));
      const savedAnswers = [];

      for (const answer of answers) {
        if (!questionIds.has(answer.attemptQuestionId)) {
          continue;
        }

        const selectedRecords = await tx.orm.public.AssignmentAnswerOption
          .where({ answerId: answer.id })
          .all();

        const snapshotOptions = await tx.orm.public.AssignmentAttemptOption
          .where({ attemptQuestionId: answer.attemptQuestionId })
          .all();

        const selectedOptionIds = selectedRecords
          .map((record) =>
            snapshotOptions.find(
              (option) => option.optionId === record.optionId,
            )?.id,
          )
          .filter((id): id is string => typeof id === "string");

        savedAnswers.push({
          attemptQuestionId: answer.attemptQuestionId,
          answerText: answer.answerText,
          selectedOptionIds,
          updatedAt: answer.updatedAt,
        });
      }

      return {
        kind: "OK" as const,
        attemptStatus: attempt.status,
        answers: savedAnswers,
      };
    });

    switch (result.kind) {
      case "NOT_FOUND":
        return errorResponse("Published assignment not found.", 404);
      case "ATTEMPT_NOT_FOUND":
        return errorResponse("Examination attempt not found.", 404);
      case "UNAVAILABLE":
        return errorResponse("Assignment batch is unavailable.", 403);
      case "FORBIDDEN":
        return errorResponse("Active batch enrollment is required.", 403);
    }

    return NextResponse.json(
      {
        success: true,
        attemptStatus: result.attemptStatus,
        answers: result.answers,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("EXAM ANSWER FETCH FAILED:", error);
    return errorResponse("Unable to retrieve examination answers.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("EXAM ANSWER DB CLOSE FAILED:", error);
    });
  }
}

export async function PUT(
  request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "STUDENT") {
    return errorResponse("Only students can save examination answers.", 403);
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

  let body: Record<string, unknown>;

  try {
    const parsed: unknown = await request.json();

    if (!isObject(parsed)) {
      return errorResponse("Request body must be a JSON object.", 400);
    }

    body = parsed;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const attemptQuestionId =
    typeof body.attemptQuestionId === "string"
      ? body.attemptQuestionId.trim()
      : "";

  if (!attemptQuestionId || attemptQuestionId.length > 128) {
    return errorResponse("A valid attemptQuestionId is required.", 400);
  }

  const hasAnswerText = Object.prototype.hasOwnProperty.call(
    body,
    "answerText",
  );
  const hasSelectedOptions = Object.prototype.hasOwnProperty.call(
    body,
    "selectedOptionIds",
  );

  if (!hasAnswerText && !hasSelectedOptions) {
    return errorResponse(
      "Provide answerText or selectedOptionIds.",
      400,
    );
  }

  let answerText: string | null = null;

  if (hasAnswerText) {
    if (typeof body.answerText !== "string") {
      return errorResponse("answerText must be a string.", 400);
    }

    if (body.answerText.length > 20000) {
      return errorResponse(
        "Answer must be 20000 characters or fewer.",
        400,
      );
    }

    answerText = body.answerText.trim() || null;
  }

  let selectedOptionIds: string[] = [];

  if (hasSelectedOptions) {
    if (
      !Array.isArray(body.selectedOptionIds) ||
      body.selectedOptionIds.length > 10 ||
      !body.selectedOptionIds.every(
        (id) => typeof id === "string" && id.trim().length > 0,
      )
    ) {
      return errorResponse(
        "selectedOptionIds must be an array of valid option ids.",
        400,
      );
    }

    selectedOptionIds = body.selectedOptionIds.map(
      (id) => (id as string).trim(),
    );

    if (new Set(selectedOptionIds).size !== selectedOptionIds.length) {
      return errorResponse("Duplicate option selections are not allowed.", 400);
    }
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx: TransactionClient) => {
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
        await tx.orm.public.AssignmentAttempt
          .where({ id: attemptId, studentId: user.id })
          .update({
            status: "AUTO_SUBMITTED",
            submittedAt: now,
            updatedAt: now,
          });

        await gradeAssignmentAttempt(
          tx,
          attemptId,
          "AUTO_SUBMITTED",
          new Date(now.epochMilliseconds),
        );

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

      const attemptQuestion =
        await tx.orm.public.AssignmentAttemptQuestion
          .where({
            id: attemptQuestionId,
            attemptId,
          })
          .first();

      if (!attemptQuestion) {
        return { kind: "QUESTION_NOT_FOUND" as const };
      }

      const questionType = String(attemptQuestion.typeSnapshot);
      const isMcq =
        questionType === "MCQ_SINGLE" ||
        questionType === "MCQ_MULTIPLE";

      if (isMcq) {
        if (hasAnswerText && answerText !== null) {
          return { kind: "INVALID_ANSWER_TYPE" as const };
        }

        if (
          questionType === "MCQ_SINGLE" &&
          selectedOptionIds.length > 1
        ) {
          return { kind: "INVALID_SELECTION" as const };
        }
      } else {
        if (selectedOptionIds.length > 0) {
          return { kind: "INVALID_ANSWER_TYPE" as const };
        }
      }

      const attemptOptions = isMcq
        ? await tx.orm.public.AssignmentAttemptOption
            .where({ attemptQuestionId })
            .all()
        : [];

      const selectedOptions = attemptOptions.filter((option) =>
        selectedOptionIds.includes(String(option.id)),
      );

      if (selectedOptions.length !== selectedOptionIds.length) {
        return { kind: "INVALID_SELECTION" as const };
      }

      const existingAnswer = await tx.orm.public.AssignmentAnswer
        .where({ attemptQuestionId })
        .first();

      const answerData = {
        answerText: isMcq ? null : answerText,
        marksAwarded: null,
        isCorrect: null,
        feedback: null,
        updatedAt: now,
      };

      const answer = existingAnswer
        ? await tx.orm.public.AssignmentAnswer
            .where({
              id: existingAnswer.id,
              attemptId,
              attemptQuestionId,
            })
            .update(answerData)
        : await tx.orm.public.AssignmentAnswer.create({
            id: crypto.randomUUID(),
            attemptId,
            attemptQuestionId,
            questionId: attemptQuestion.questionId,
            ...answerData,
            createdAt: now,
          });

      if (!answer) {
        return { kind: "ANSWER_SAVE_FAILED" as const };
      }

      if (existingAnswer) {
        await tx.orm.public.AssignmentAnswerOption
          .where({ answerId: existingAnswer.id })
          .delete();
      }

      for (const option of selectedOptions) {
        await tx.orm.public.AssignmentAnswerOption.create({
          id: crypto.randomUUID(),
          answerId: answer.id,
          optionId: option.optionId,
          createdAt: now,
        });
      }

      return {
        kind: "OK" as const,
        answer: {
          id: answer.id,
          attemptQuestionId,
          answerText: answer.answerText,
          selectedOptionIds,
          updatedAt: answer.updatedAt,
        },
      };
    });

    switch (result.kind) {
      case "NOT_FOUND":
        return errorResponse("Published assignment not found.", 404);

      case "ATTEMPT_NOT_FOUND":
        return errorResponse("Examination attempt not found.", 404);

      case "ATTEMPT_CLOSED":
        return errorResponse("This examination attempt is already closed.", 409);

      case "EXPIRED":
        return errorResponse(
          "The examination time has expired. Your attempt was auto-submitted.",
          409,
        );

      case "UNAVAILABLE":
        return errorResponse("Assignment batch is unavailable.", 403);

      case "FORBIDDEN":
        return errorResponse("Active batch enrollment is required.", 403);

      case "QUESTION_NOT_FOUND":
        return errorResponse(
          "Question does not belong to this examination attempt.",
          404,
        );

      case "INVALID_ANSWER_TYPE":
        return errorResponse(
          "Answer format does not match the question type.",
          400,
        );

      case "INVALID_SELECTION":
        return errorResponse(
          "One or more selected options are invalid.",
          400,
        );


      case "ANSWER_SAVE_FAILED":
        return errorResponse("Unable to persist examination answer.", 500);

    }

    return NextResponse.json(
      {
        success: true,
        message: "Examination answer saved successfully.",
        answer: result.answer,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("EXAM ANSWER SAVE FAILED:", error);

    return errorResponse(
      "Unable to save examination answer.",
      500,
    );
  } finally {
    await db.close().catch((error) => {
      console.error("EXAM ANSWER DB CLOSE FAILED:", error);
    });
  }
}
