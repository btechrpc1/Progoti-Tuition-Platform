import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

const QUESTION_TYPES = [
  "MCQ_SINGLE",
  "MCQ_MULTIPLE",
  "SHORT_ANSWER",
  "LONG_ANSWER",
  "NUMERICAL",
  "IMAGE_BASED",
] as const;

type QuestionType = (typeof QUESTION_TYPES)[number];

type QuestionOptionInput = {
  text?: unknown;
  isCorrect?: unknown;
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

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can manage question banks.", 403);
  }

  const url = new URL(request.url);
  const assignmentId = url.searchParams.get("assignmentId")?.trim() ?? "";

  if (!assignmentId) {
    return errorResponse("Assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment) {
      return errorResponse("Assignment not found.", 404);
    }

    const batch = await db.orm.public.Batch
      .where({
        id: assignment.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return errorResponse("Assignment not found.", 404);
    }

    const questions = await db.orm.public.AssignmentQuestion
      .where({ assignmentId })
      .all();

    questions.sort((a, b) => Number(a.position) - Number(b.position));

    const result = [];

    for (const question of questions) {
      const options = await db.orm.public.AssignmentQuestionOption
        .where({ questionId: question.id })
        .all();

      options.sort((a, b) => Number(a.position) - Number(b.position));

      result.push({
        ...question,
        options,
      });
    }

    return NextResponse.json(
      {
        success: true,
        assignment: {
          id: assignment.id,
          title: assignment.title,
          status: assignment.status,
          maxMarks: assignment.maxMarks,
        },
        count: result.length,
        questions: result,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT QUESTIONS GET FAILED:", error);
    return errorResponse("Unable to load assignment questions.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT QUESTIONS GET DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can create questions.", 403);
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

  const assignmentId =
    typeof body.assignmentId === "string"
      ? body.assignmentId.trim()
      : "";

  const prompt =
    typeof body.prompt === "string"
      ? body.prompt.trim()
      : "";

  if (!assignmentId) {
    return errorResponse("Assignment id is required.", 400);
  }

  if (!prompt) {
    return errorResponse("Question prompt is required.", 400);
  }

  if (prompt.length > 10000) {
    return errorResponse("Question prompt must be 10000 characters or fewer.", 400);
  }

  if (
    typeof body.type !== "string" ||
    !QUESTION_TYPES.includes(body.type as QuestionType)
  ) {
    return errorResponse("Invalid question type.", 400);
  }

  const type = body.type as QuestionType;

  const explanation =
    body.explanation === undefined || body.explanation === null
      ? null
      : typeof body.explanation === "string"
        ? body.explanation.trim() || null
        : undefined;

  if (explanation === undefined) {
    return errorResponse("Explanation must be a string or null.", 400);
  }

  if (explanation && explanation.length > 5000) {
    return errorResponse("Explanation must be 5000 characters or fewer.", 400);
  }

  const marks = body.marks === undefined ? 1 : body.marks;

  if (
    typeof marks !== "number" ||
    !Number.isInteger(marks) ||
    marks < 1 ||
    marks > 100000
  ) {
    return errorResponse("Marks must be a positive integer up to 100000.", 400);
  }

  const negativeMarks =
    body.negativeMarks === undefined ? 0 : body.negativeMarks;

  if (
    typeof negativeMarks !== "number" ||
    !Number.isInteger(negativeMarks) ||
    negativeMarks < 0 ||
    negativeMarks > marks
  ) {
    return errorResponse(
      "Negative marks must be a non-negative integer no greater than question marks.",
      400,
    );
  }

  const position = body.position === undefined ? 0 : body.position;

  if (
    typeof position !== "number" ||
    !Number.isInteger(position) ||
    position < 0 ||
    position > 100000
  ) {
    return errorResponse("Position must be a non-negative integer.", 400);
  }

  const isRequired =
    body.isRequired === undefined ? true : body.isRequired;

  if (typeof isRequired !== "boolean") {
    return errorResponse("isRequired must be a boolean.", 400);
  }

  let options: QuestionOptionInput[] = [];

  if (body.options !== undefined) {
    if (!Array.isArray(body.options)) {
      return errorResponse("Options must be an array.", 400);
    }

    if (!body.options.every(isObject)) {
      return errorResponse("Every option must be a JSON object.", 400);
    }

    options = body.options as QuestionOptionInput[];
  }

  const isMcq =
    type === "MCQ_SINGLE" || type === "MCQ_MULTIPLE";

  if (isMcq && (options.length < 2 || options.length > 10)) {
    return errorResponse("MCQ questions require between 2 and 10 options.", 400);
  }

  if (!isMcq && options.length > 0) {
    return errorResponse("Options are only supported for MCQ questions.", 400);
  }

  const normalizedOptions: {
    text: string;
    isCorrect: boolean;
    position: number;
  }[] = [];

  for (let index = 0; index < options.length; index += 1) {
    const option = options[index];

    if (
      typeof option.text !== "string" ||
      !option.text.trim() ||
      option.text.trim().length > 2000
    ) {
      return errorResponse(
        `Option ${index + 1} must contain 1 to 2000 characters.`,
        400,
      );
    }

    if (
      option.isCorrect !== undefined &&
      typeof option.isCorrect !== "boolean"
    ) {
      return errorResponse(
        `Option ${index + 1} isCorrect must be a boolean.`,
        400,
      );
    }

    normalizedOptions.push({
      text: option.text.trim(),
      isCorrect: option.isCorrect === true,
      position: index,
    });
  }

  const correctCount = normalizedOptions.filter(
    (option) => option.isCorrect,
  ).length;

  if (type === "MCQ_SINGLE" && correctCount !== 1) {
    return errorResponse(
      "Single-choice MCQ must have exactly one correct option.",
      400,
    );
  }

  if (type === "MCQ_MULTIPLE" && correctCount < 1) {
    return errorResponse(
      "Multiple-choice MCQ must have at least one correct option.",
      400,
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment) {
      return errorResponse("Assignment not found.", 404);
    }

    const batch = await db.orm.public.Batch
      .where({
        id: assignment.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return errorResponse("Assignment not found.", 404);
    }

    if (batch.status !== "ACTIVE") {
      return errorResponse("Cannot edit questions in an archived batch.", 400);
    }

    if (assignment.status !== "DRAFT") {
      return errorResponse(
        "Questions can only be added while the assignment is in DRAFT status.",
        400,
      );
    }

    const now = Temporal.Now.instant();

    const question = await db.transaction(async (tx) => {
      const createdQuestion = await tx.orm.public.AssignmentQuestion.create({
        id: crypto.randomUUID(),
        assignmentId,
        type,
        prompt,
        explanation,
        marks,
        negativeMarks,
        position,
        isRequired,
        createdAt: now,
        updatedAt: now,
      });

      const createdOptions = [];

      for (const option of normalizedOptions) {
        const createdOption =
          await tx.orm.public.AssignmentQuestionOption.create({
            id: crypto.randomUUID(),
            questionId: createdQuestion.id,
            text: option.text,
            isCorrect: option.isCorrect,
            position: option.position,
            createdAt: now,
          });

        createdOptions.push(createdOption);
      }

      return {
        ...createdQuestion,
        options: createdOptions,
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: "Question created successfully.",
        question,
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT QUESTION CREATE FAILED:", error);
    return errorResponse("Unable to create assignment question.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT QUESTIONS POST DB CLOSE FAILED:", error);
    });
  }
}
