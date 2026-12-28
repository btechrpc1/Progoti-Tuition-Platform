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

type RouteContext = {
  params: Promise<{ questionId: string }>;
};

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeOptions(value: unknown, type: QuestionType) {
  if (!Array.isArray(value)) {
    return { valid: false as const, error: "Options must be an array." };
  }

  const isMcq = type === "MCQ_SINGLE" || type === "MCQ_MULTIPLE";

  if (!isMcq && value.length > 0) {
    return { valid: false as const, error: "Options are only supported for MCQ questions." };
  }
  if (isMcq && (value.length < 2 || value.length > 10)) {
    return { valid: false as const, error: "MCQ questions require between 2 and 10 options." };
  }

  const options: { text: string; isCorrect: boolean; position: number }[] = [];

  for (let index = 0; index < value.length; index += 1) {
    const option = value[index];
    if (
      !isObject(option) ||
      typeof option.text !== "string" ||
      !option.text.trim() ||
      option.text.trim().length > 2000 ||
      (option.isCorrect !== undefined && typeof option.isCorrect !== "boolean")
    ) {
      return { valid: false as const, error: `Option ${index + 1} is invalid.` };
    }
    options.push({
      text: option.text.trim(),
      isCorrect: option.isCorrect === true,
      position: index,
    });
  }

  const correctCount = options.filter((option) => option.isCorrect).length;
  if (type === "MCQ_SINGLE" && correctCount !== 1) {
    return { valid: false as const, error: "Single-choice MCQ must have exactly one correct option." };
  }
  if (type === "MCQ_MULTIPLE" && correctCount < 1) {
    return { valid: false as const, error: "Multiple-choice MCQ must have at least one correct option." };
  }

  return { valid: true as const, options };
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") return errorResponse("Only tutors can edit bank questions.", 403);

  const { questionId: rawId } = await params;
  const questionId = rawId?.trim() ?? "";
  if (!questionId || questionId.length > 128) {
    return errorResponse("A valid question id is required.", 400);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!isObject(parsed)) return errorResponse("Request body must be a JSON object.", 400);
    body = parsed;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const allowed = new Set([
    "prompt", "type", "explanation", "marks", "negativeMarks",
    "subject", "className", "topic", "difficulty", "options",
  ]);
  const keys = Object.keys(body);
  if (keys.length === 0) return errorResponse("At least one field must be provided.", 400);
  const unsupported = keys.find((key) => !allowed.has(key));
  if (unsupported) return errorResponse(`Unsupported field: ${unsupported}.`, 400);

  const prompt =
    body.prompt === undefined
      ? undefined
      : typeof body.prompt === "string" ? body.prompt.trim() : null;
  if (prompt === null || (prompt !== undefined && (!prompt || prompt.length > 10000))) {
    return errorResponse("Question prompt must contain 1 to 10000 characters.", 400);
  }

  const type =
    body.type === undefined
      ? undefined
      : typeof body.type === "string" && QUESTION_TYPES.includes(body.type as QuestionType)
        ? body.type as QuestionType
        : null;
  if (type === null) return errorResponse("Invalid question type.", 400);

  const textFields = ["explanation", "subject", "className", "topic", "difficulty"] as const;
  const limits = { explanation: 5000, subject: 120, className: 80, topic: 160, difficulty: 40 };
  const textValues: Record<string, string | null> = {};

  for (const field of textFields) {
    if (body[field] === undefined) continue;
    const value = body[field];
    if (value !== null && typeof value !== "string") {
      return errorResponse(`${field} must be a string or null.`, 400);
    }
    const normalized = typeof value === "string" ? value.trim() || null : null;
    if (normalized && normalized.length > limits[field]) {
      return errorResponse(`${field} exceeds its maximum length.`, 400);
    }
    textValues[field] = normalized;
  }

  const marks = body.marks;
  if (marks !== undefined &&
    (typeof marks !== "number" || !Number.isInteger(marks) || marks < 1 || marks > 100000)) {
    return errorResponse("Marks must be a positive integer up to 100000.", 400);
  }

  const negativeMarks = body.negativeMarks;
  if (negativeMarks !== undefined &&
    (typeof negativeMarks !== "number" || !Number.isInteger(negativeMarks) || negativeMarks < 0 || negativeMarks > 100000)) {
    return errorResponse("Negative marks must be a non-negative integer.", 400);
  }

  const db = createDb();
  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const question = await tx.orm.public.TutorQuestionBankItem
        .where({ id: questionId, tutorId: user.id })
        .first();

      if (!question) return { kind: "NOT_FOUND" as const };

      const nextType = type ?? question.type as QuestionType;
      const nextMarks = marks === undefined ? Number(question.marks) : marks;
      const nextNegativeMarks =
        negativeMarks === undefined ? Number(question.negativeMarks) : negativeMarks;

      if (nextNegativeMarks > nextMarks) {
        return { kind: "INVALID_MARKS" as const };
      }

      let normalizedOptions:
        | { text: string; isCorrect: boolean; position: number }[]
        | undefined;

      if (body.options !== undefined || type !== undefined) {
        const existingOptions = await tx.orm.public.TutorQuestionBankOption
          .where({ questionId })
          .all();

        const sourceOptions = body.options !== undefined
          ? body.options
          : existingOptions.map((option) => ({
              text: option.text,
              isCorrect: option.isCorrect,
            }));

        const normalized = normalizeOptions(sourceOptions, nextType);
        if (!normalized.valid) {
          return { kind: "INVALID_OPTIONS" as const, error: normalized.error };
        }
        normalizedOptions = normalized.options;

        for (const option of existingOptions) {
          await tx.orm.public.TutorQuestionBankOption
            .where({ id: option.id })
            .delete();
        }

        const now = Temporal.Now.instant();
        for (const option of normalizedOptions) {
          await tx.orm.public.TutorQuestionBankOption.create({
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
      if (type !== undefined) updateData.type = type;
      if (marks !== undefined) updateData.marks = marks;
      if (negativeMarks !== undefined) updateData.negativeMarks = negativeMarks;
      for (const field of textFields) {
        if (textValues[field] !== undefined) updateData[field] = textValues[field];
      }

      await tx.orm.public.TutorQuestionBankItem
        .where({ id: questionId, tutorId: user.id })
        .update(updateData);

      return { kind: "OK" as const };
    });

    if (result.kind === "NOT_FOUND") return errorResponse("Question not found.", 404);
    if (result.kind === "INVALID_MARKS") return errorResponse("Negative marks cannot exceed question marks.", 400);
    if (result.kind === "INVALID_OPTIONS") return errorResponse(result.error, 400);

    return NextResponse.json(
      { success: true, message: "Question bank item updated successfully." },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION BANK PATCH FAILED:", error);
    return errorResponse("Unable to update question bank item.", 500);
  } finally {
    await db.close().catch((error) => console.error("QUESTION BANK PATCH DB CLOSE FAILED:", error));
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") return errorResponse("Only tutors can delete bank questions.", 403);

  const { questionId: rawId } = await params;
  const questionId = rawId?.trim() ?? "";
  if (!questionId || questionId.length > 128) {
    return errorResponse("A valid question id is required.", 400);
  }

  const db = createDb();
  try {
    await db.connect();

    const deleted = await db.transaction(async (tx) => {
      const question = await tx.orm.public.TutorQuestionBankItem
        .where({ id: questionId, tutorId: user.id })
        .first();

      if (!question) return false;

      const options = await tx.orm.public.TutorQuestionBankOption
        .where({ questionId })
        .all();

      for (const option of options) {
        await tx.orm.public.TutorQuestionBankOption
          .where({ id: option.id })
          .delete();
      }

      await tx.orm.public.TutorQuestionBankItem
        .where({ id: questionId, tutorId: user.id })
        .delete();

      return true;
    });

    if (!deleted) return errorResponse("Question not found.", 404);

    return NextResponse.json(
      { success: true, message: "Question deleted from question bank." },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION BANK DELETE FAILED:", error);
    return errorResponse("Unable to delete question bank item.", 500);
  } finally {
    await db.close().catch((error) => console.error("QUESTION BANK DELETE DB CLOSE FAILED:", error));
  }
}
