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

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function optionalText(value: unknown, field: string, max: number) {
  if (value === undefined || value === null) {
    return { valid: true as const, value: null };
  }
  if (typeof value !== "string" || value.trim().length > max) {
    return { valid: false as const, value: null, error: `${field} must be a string of ${max} characters or fewer.` };
  }
  return { valid: true as const, value: value.trim() || null };
}

function normalizeOptions(value: unknown, type: QuestionType) {
  if (value === undefined) value = [];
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

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") return errorResponse("Only tutors can access the question bank.", 403);

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const subject = url.searchParams.get("subject")?.trim() ?? "";
  const className = url.searchParams.get("className")?.trim() ?? "";
  const topic = url.searchParams.get("topic")?.trim() ?? "";
  const type = url.searchParams.get("type")?.trim() ?? "";
  const difficulty = url.searchParams.get("difficulty")?.trim() ?? "";

  if (type && !QUESTION_TYPES.includes(type as QuestionType)) {
    return errorResponse("Invalid question type filter.", 400);
  }

  const db = createDb();
  try {
    await db.connect();

    const rows = (await db.orm.public.TutorQuestionBankItem
      .where({ tutorId: user.id })
      .all()) as unknown as Array<{
        id: string;
        tutorId: string;
        subject: string | null;
        className: string | null;
        topic: string | null;
        difficulty: string | null;
        type: QuestionType;
        prompt: string;
        explanation: string | null;
        marks: number;
        negativeMarks: number;
        createdAt: { toString(): string };
        updatedAt: { toString(): string };
      }>;

    const filtered = rows.filter((item) =>
      (!search || item.prompt.toLowerCase().includes(search) ||
        (item.explanation ?? "").toLowerCase().includes(search)) &&
      (!subject || item.subject === subject) &&
      (!className || item.className === className) &&
      (!topic || item.topic === topic) &&
      (!type || item.type === type) &&
      (!difficulty || item.difficulty === difficulty)
    );

    filtered.sort((a, b) => b.createdAt.toString().localeCompare(a.createdAt.toString()));

    const questions = [];
    for (const item of filtered) {
      const options = await db.orm.public.TutorQuestionBankOption
        .where({ questionId: item.id })
        .all();
      options.sort((a, b) => Number(a.position) - Number(b.position));
      questions.push({ ...item, options });
    }

    return NextResponse.json(
      { success: true, count: questions.length, questions },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION BANK GET FAILED:", error);
    return errorResponse("Unable to load question bank.", 500);
  } finally {
    await db.close().catch((error) => console.error("QUESTION BANK GET DB CLOSE FAILED:", error));
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") return errorResponse("Only tutors can create bank questions.", 403);

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!isObject(parsed)) return errorResponse("Request body must be a JSON object.", 400);
    body = parsed;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 10000) {
    return errorResponse("Question prompt must contain 1 to 10000 characters.", 400);
  }

  if (typeof body.type !== "string" || !QUESTION_TYPES.includes(body.type as QuestionType)) {
    return errorResponse("Invalid question type.", 400);
  }
  const type = body.type as QuestionType;

  const explanation = optionalText(body.explanation, "Explanation", 5000);
  const subject = optionalText(body.subject, "Subject", 120);
  const className = optionalText(body.className, "Class", 80);
  const topic = optionalText(body.topic, "Topic", 160);
  const difficulty = optionalText(body.difficulty, "Difficulty", 40);

  for (const field of [explanation, subject, className, topic, difficulty]) {
    if (!field.valid) return errorResponse(field.error, 400);
  }

  const marks = body.marks === undefined ? 1 : body.marks;
  const negativeMarks = body.negativeMarks === undefined ? 0 : body.negativeMarks;

  if (typeof marks !== "number" || !Number.isInteger(marks) || marks < 1 || marks > 100000) {
    return errorResponse("Marks must be a positive integer up to 100000.", 400);
  }
  if (
    typeof negativeMarks !== "number" ||
    !Number.isInteger(negativeMarks) ||
    negativeMarks < 0 ||
    negativeMarks > marks
  ) {
    return errorResponse("Negative marks must be between 0 and question marks.", 400);
  }

  const normalized = normalizeOptions(body.options, type);
  if (!normalized.valid) return errorResponse(normalized.error, 400);

  const db = createDb();
  try {
    await db.connect();
    const now = Temporal.Now.instant();

    const question = await db.transaction(async (tx) => {
      const created = await tx.orm.public.TutorQuestionBankItem.create({
        id: crypto.randomUUID(),
        tutorId: user.id,
        subject: subject.value,
        className: className.value,
        topic: topic.value,
        difficulty: difficulty.value,
        type,
        prompt,
        explanation: explanation.value,
        marks,
        negativeMarks,
        createdAt: now,
        updatedAt: now,
      });

      const createdOptions = [];
      for (const option of normalized.options) {
        createdOptions.push(
          await tx.orm.public.TutorQuestionBankOption.create({
            id: crypto.randomUUID(),
            questionId: created.id,
            text: option.text,
            isCorrect: option.isCorrect,
            position: option.position,
            createdAt: now,
          }),
        );
      }
      return { ...created, options: createdOptions };
    });

    return NextResponse.json(
      { success: true, message: "Question saved to your question bank.", question },
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("QUESTION BANK CREATE FAILED:", error);
    return errorResponse("Unable to save question to question bank.", 500);
  } finally {
    await db.close().catch((error) => console.error("QUESTION BANK POST DB CLOSE FAILED:", error));
  }
}
