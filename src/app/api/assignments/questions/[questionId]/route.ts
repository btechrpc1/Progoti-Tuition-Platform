import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

type RouteContext = {
  params: Promise<{ questionId: string }>;
};

type QuestionOptionInput = {
  text?: unknown;
  isCorrect?: unknown;
};

const PATCH_FIELDS = new Set([
  "prompt",
  "explanation",
  "marks",
  "negativeMarks",
  "position",
  "isRequired",
  "options",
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

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function isMcq(type: string) {
  return type === "MCQ_SINGLE" || type === "MCQ_MULTIPLE";
}

function normalizeOptions(
  value: unknown,
  type: string,
):
  | {
      success: true;
      options: {
        text: string;
        isCorrect: boolean;
        position: number;
      }[];
    }
  | { success: false; error: string } {
  if (!Array.isArray(value)) {
    return { success: false, error: "Options must be an array." };
  }

  if (!isMcq(type)) {
    return value.length === 0
      ? { success: true, options: [] }
      : {
          success: false,
          error: "Options are only supported for MCQ questions.",
        };
  }

  if (value.length < 2 || value.length > 10) {
    return {
      success: false,
      error: "MCQ questions require between 2 and 10 options.",
    };
  }

  const options: {
    text: string;
    isCorrect: boolean;
    position: number;
  }[] = [];

  for (let index = 0; index < value.length; index += 1) {
    const option = value[index] as QuestionOptionInput;

    if (
      !isObject(option) ||
      typeof option.text !== "string" ||
      !option.text.trim() ||
      option.text.trim().length > 2000
    ) {
      return {
        success: false,
        error: `Option ${index + 1} must contain 1 to 2000 characters.`,
      };
    }

    if (
      option.isCorrect !== undefined &&
      typeof option.isCorrect !== "boolean"
    ) {
      return {
        success: false,
        error: `Option ${index + 1} isCorrect must be a boolean.`,
      };
    }

    options.push({
      text: option.text.trim(),
      isCorrect: option.isCorrect === true,
      position: index,
    });
  }

  const correctCount = options.filter((option) => option.isCorrect).length;

  if (type === "MCQ_SINGLE" && correctCount !== 1) {
    return {
      success: false,
      error: "Single-choice MCQ must have exactly one correct option.",
    };
  }

  if (type === "MCQ_MULTIPLE" && correctCount < 1) {
    return {
      success: false,
      error: "Multiple-choice MCQ must have at least one correct option.",
    };
  }

  return { success: true, options };
}

type TransactionClient = Parameters<
  Parameters<ReturnType<typeof createDb>["transaction"]>[0]
>[0];

async function checkQuestionAccess(
  tx: TransactionClient,
  questionId: string,
  tutorId: string,
) {
  const question = await tx.orm.public.AssignmentQuestion
    .where({ id: questionId })
    .first();

  if (!question) return { kind: "NOT_FOUND" as const };

  const assignment = await tx.orm.public.Assignment
    .where({ id: question.assignmentId })
    .first();

  if (!assignment) return { kind: "NOT_FOUND" as const };

  const batch = await tx.orm.public.Batch
    .where({
      id: assignment.batchId,
      tutorId,
    })
    .first();

  if (!batch) return { kind: "NOT_FOUND" as const };

  if (batch.status !== "ACTIVE") {
    return { kind: "INACTIVE_BATCH" as const };
  }

  if (assignment.status !== "DRAFT") {
    return { kind: "NOT_DRAFT" as const };
  }

  return {
    kind: "OK" as const,
    question,
    assignment,
  };
}

function accessError(kind: string) {
  if (kind === "INACTIVE_BATCH") {
    return errorResponse("Cannot modify questions in an archived batch.", 400);
  }

  if (kind === "NOT_DRAFT") {
    return errorResponse(
      "Questions can only be modified while the assignment is in DRAFT status.",
      400,
    );
  }

  return errorResponse("Question not found.", 404);
}

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can edit questions.", 403);
  }

  const { questionId: rawQuestionId } = await params;
  const questionId = rawQuestionId?.trim() ?? "";

  if (!questionId || questionId.length > 128) {
    return errorResponse("A valid question id is required.", 400);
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

  const keys = Object.keys(body);

  if (keys.length === 0) {
    return errorResponse("At least one field must be provided.", 400);
  }

  const unsupported = keys.find((key) => !PATCH_FIELDS.has(key));

  if (unsupported) {
    return errorResponse(`Unsupported field: ${unsupported}.`, 400);
  }

  const prompt =
    body.prompt === undefined
      ? undefined
      : typeof body.prompt === "string"
        ? body.prompt.trim()
        : null;

  if (prompt === null || (prompt !== undefined && !prompt)) {
    return errorResponse("Question prompt must be a non-empty string.", 400);
  }

  if (prompt !== undefined && prompt.length > 10000) {
    return errorResponse("Question prompt must be 10000 characters or fewer.", 400);
  }

  const explanation =
    body.explanation === undefined
      ? undefined
      : body.explanation === null
        ? null
        : typeof body.explanation === "string"
          ? body.explanation.trim() || null
          : false;

  if (explanation === false) {
    return errorResponse("Explanation must be a string or null.", 400);
  }

  if (
    typeof explanation === "string" &&
    explanation.length > 5000
  ) {
    return errorResponse("Explanation must be 5000 characters or fewer.", 400);
  }

  const marks = body.marks;

  if (
    marks !== undefined &&
    (typeof marks !== "number" ||
      !Number.isInteger(marks) ||
      marks < 1 ||
      marks > 100000)
  ) {
    return errorResponse("Marks must be a positive integer up to 100000.", 400);
  }

  const negativeMarks = body.negativeMarks;

  if (
    negativeMarks !== undefined &&
    (typeof negativeMarks !== "number" ||
      !Number.isInteger(negativeMarks) ||
      negativeMarks < 0 ||
      negativeMarks > 100000)
  ) {
    return errorResponse("Negative marks must be a non-negative integer.", 400);
  }

  const position = body.position;

  if (
    position !== undefined &&
    (typeof position !== "number" ||
      !Number.isInteger(position) ||
      position < 0 ||
      position > 100000)
  ) {
    return errorResponse("Position must be a non-negative integer.", 400);
  }

  const isRequired = body.isRequired;

  if (isRequired !== undefined && typeof isRequired !== "boolean") {
    return errorResponse("isRequired must be a boolean.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const access = await checkQuestionAccess(tx, questionId, user.id);

      if (access.kind !== "OK") return access;

      const existingQuestion = access.question;
      const updatedMarks =
        marks === undefined ? Number(existingQuestion.marks) : marks;
      const updatedNegativeMarks =
        negativeMarks === undefined
          ? Number(existingQuestion.negativeMarks)
          : negativeMarks;

      if (updatedNegativeMarks > updatedMarks) {
        return { kind: "INVALID_NEGATIVE_MARKS" as const };
      }

      const answers = await tx.orm.public.AssignmentAnswer
        .where({ questionId })
        .all();

      const attemptQuestions = await tx.orm.public.AssignmentAttemptQuestion
        .where({ questionId })
        .all();

      if (answers.length > 0 || attemptQuestions.length > 0) {
        return { kind: "HISTORICAL_ATTEMPTS" as const };
      }

      let normalizedOptions:
        | {
            text: string;
            isCorrect: boolean;
            position: number;
          }[]
        | undefined;

      if (body.options !== undefined) {
        const normalized = normalizeOptions(
          body.options,
          String(existingQuestion.type),
        );

        if (!normalized.success) {
          return {
            kind: "INVALID_OPTIONS" as const,
            error: normalized.error,
          };
        }

        normalizedOptions = normalized.options;

        const existingOptions = await tx.orm.public.AssignmentQuestionOption
          .where({ questionId })
          .all();

        for (const option of existingOptions) {
          const selectedAnswers = await tx.orm.public.AssignmentAnswerOption
            .where({ optionId: option.id })
            .all();

          const attemptOptions = await tx.orm.public.AssignmentAttemptOption
            .where({ optionId: option.id })
            .all();

          if (selectedAnswers.length > 0 || attemptOptions.length > 0) {
            return { kind: "HISTORICAL_OPTIONS" as const };
          }
        }

        for (const option of existingOptions) {
          await tx.orm.public.AssignmentQuestionOption
            .where({ id: option.id })
            .delete();
        }

        const now = Temporal.Now.instant();

        for (const option of normalizedOptions) {
          await tx.orm.public.AssignmentQuestionOption.create({
            id: crypto.randomUUID(),
            questionId,
            text: option.text,
            isCorrect: option.isCorrect,
            position: option.position,
            createdAt: now,
          });
        }
      }

      const updateData: Record<string, unknown> = {
        updatedAt: Temporal.Now.instant(),
      };

      if (prompt !== undefined) updateData.prompt = prompt;
      if (explanation !== undefined) updateData.explanation = explanation;
      if (marks !== undefined) updateData.marks = marks;
      if (negativeMarks !== undefined) {
        updateData.negativeMarks = negativeMarks;
      }
      if (position !== undefined) updateData.position = position;
      if (isRequired !== undefined) updateData.isRequired = isRequired;

      await tx.orm.public.AssignmentQuestion
        .where({ id: questionId })
        .update(updateData);

      const updatedQuestion = await tx.orm.public.AssignmentQuestion
        .where({ id: questionId })
        .first();

      const updatedOptions = await tx.orm.public.AssignmentQuestionOption
        .where({ questionId })
        .all();

      updatedOptions.sort(
        (a, b) => Number(a.position) - Number(b.position),
      );

      return {
        kind: "OK" as const,
        question: {
          ...updatedQuestion,
          options: updatedOptions,
        },
      };
    });

    if (result.kind !== "OK") {
      if (result.kind === "INVALID_NEGATIVE_MARKS") {
        return errorResponse(
          "Negative marks cannot exceed the question marks.",
          400,
        );
      }

      if (
        result.kind === "HISTORICAL_ATTEMPTS" ||
        result.kind === "HISTORICAL_OPTIONS"
      ) {
        return errorResponse(
          "This question has historical attempt or answer records and cannot be modified.",
          409,
        );
      }

      if (result.kind === "INVALID_OPTIONS") {
        return errorResponse(result.error, 400);
      }

      return accessError(result.kind);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Question updated successfully.",
        question: result.question,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT QUESTION UPDATE FAILED:", error);
    return errorResponse("Unable to update assignment question.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT QUESTION PATCH DB CLOSE FAILED:", error);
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
    return errorResponse("Only tutors can delete questions.", 403);
  }

  const { questionId: rawQuestionId } = await params;
  const questionId = rawQuestionId?.trim() ?? "";

  if (!questionId || questionId.length > 128) {
    return errorResponse("A valid question id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const access = await checkQuestionAccess(tx, questionId, user.id);

      if (access.kind !== "OK") return access;

      const answers = await tx.orm.public.AssignmentAnswer
        .where({ questionId })
        .all();

      const attemptQuestions = await tx.orm.public.AssignmentAttemptQuestion
        .where({ questionId })
        .all();

      const attachments = await tx.orm.public.AssignmentAttachment
        .where({ questionId })
        .all();

      if (
        answers.length > 0 ||
        attemptQuestions.length > 0 ||
        attachments.length > 0
      ) {
        return { kind: "HAS_DEPENDENCIES" as const };
      }

      const options = await tx.orm.public.AssignmentQuestionOption
        .where({ questionId })
        .all();

      for (const option of options) {
        const selectedAnswers = await tx.orm.public.AssignmentAnswerOption
          .where({ optionId: option.id })
          .all();

        const attemptOptions = await tx.orm.public.AssignmentAttemptOption
          .where({ optionId: option.id })
          .all();

        if (selectedAnswers.length > 0 || attemptOptions.length > 0) {
          return { kind: "HAS_DEPENDENCIES" as const };
        }
      }

      for (const option of options) {
        await tx.orm.public.AssignmentQuestionOption
          .where({ id: option.id })
          .delete();
      }

      await tx.orm.public.AssignmentQuestion
        .where({ id: questionId })
        .delete();

      return { kind: "OK" as const };
    });

    if (result.kind !== "OK") {
      if (result.kind === "HAS_DEPENDENCIES") {
        return errorResponse(
          "This question has answer, attempt, or attachment history and cannot be deleted.",
          409,
        );
      }

      return accessError(result.kind);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Question deleted successfully.",
        questionId,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT QUESTION DELETE FAILED:", error);
    return errorResponse("Unable to delete assignment question.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT QUESTION DELETE DB CLOSE FAILED:", error);
    });
  }
}
