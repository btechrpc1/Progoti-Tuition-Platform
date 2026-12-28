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
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(
  request: Request,
  context: {
    params: Promise<{ assignmentId: string; attachmentId: string }>;
  },
) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);

  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can approve extracted questions.", 403);
  }

  const { assignmentId, attachmentId } = await context.params;

  if (!assignmentId || !attachmentId) {
    return errorResponse("Assignment and attachment ids are required.", 400);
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

  if (!Array.isArray(body.questions) || body.questions.length < 1) {
    return errorResponse("At least one reviewed question is required.", 400);
  }

  if (body.questions.length > 200) {
    return errorResponse("A maximum of 200 questions can be reviewed at once.", 400);
  }

  const normalizedQuestions: {
    type: QuestionType;
    prompt: string;
    explanation: string | null;
    marks: number;
    negativeMarks: number;
    position: number;
    isRequired: boolean;
    options: { text: string; isCorrect: boolean; position: number }[];
  }[] = [];

  for (let index = 0; index < body.questions.length; index += 1) {
    const input = body.questions[index];

    if (!isObject(input)) {
      return errorResponse(`Question ${index + 1} must be an object.`, 400);
    }

    const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";

    if (!prompt || prompt.length > 10000) {
      return errorResponse(
        `Question ${index + 1} must contain 1 to 10000 characters.`,
        400,
      );
    }

    if (
      typeof input.type !== "string" ||
      !QUESTION_TYPES.includes(input.type as QuestionType)
    ) {
      return errorResponse(`Question ${index + 1} has an invalid type.`, 400);
    }

    const type = input.type as QuestionType;

    const explanation =
      input.explanation === undefined || input.explanation === null
        ? null
        : typeof input.explanation === "string"
          ? input.explanation.trim() || null
          : undefined;

    if (explanation === undefined || (explanation && explanation.length > 5000)) {
      return errorResponse(`Question ${index + 1} has an invalid explanation.`, 400);
    }

    const marks = input.marks === undefined ? 1 : input.marks;

    if (
      typeof marks !== "number" ||
      !Number.isInteger(marks) ||
      marks < 1 ||
      marks > 100000
    ) {
      return errorResponse(`Question ${index + 1} has invalid marks.`, 400);
    }

    const negativeMarks = input.negativeMarks === undefined ? 0 : input.negativeMarks;

    if (
      typeof negativeMarks !== "number" ||
      !Number.isInteger(negativeMarks) ||
      negativeMarks < 0 ||
      negativeMarks > marks
    ) {
      return errorResponse(`Question ${index + 1} has invalid negative marks.`, 400);
    }

    const isRequired = input.isRequired === undefined ? true : input.isRequired;

    if (typeof isRequired !== "boolean") {
      return errorResponse(`Question ${index + 1} has invalid isRequired value.`, 400);
    }

    const rawOptions = input.options === undefined ? [] : input.options;

    if (!Array.isArray(rawOptions) || !rawOptions.every(isObject)) {
      return errorResponse(`Question ${index + 1} has invalid options.`, 400);
    }

    const isMcq = type === "MCQ_SINGLE" || type === "MCQ_MULTIPLE";

    if (isMcq && (rawOptions.length < 2 || rawOptions.length > 10)) {
      return errorResponse(
        `Question ${index + 1} MCQ requires between 2 and 10 options.`,
        400,
      );
    }

    if (!isMcq && rawOptions.length > 0) {
      return errorResponse(
        `Question ${index + 1} cannot have options for this question type.`,
        400,
      );
    }

    const options = [];

    for (let optionIndex = 0; optionIndex < rawOptions.length; optionIndex += 1) {
      const option = rawOptions[optionIndex];

      if (
        typeof option.text !== "string" ||
        !option.text.trim() ||
        option.text.trim().length > 2000
      ) {
        return errorResponse(
          `Question ${index + 1}, option ${optionIndex + 1} has invalid text.`,
          400,
        );
      }

      if (option.isCorrect !== undefined && typeof option.isCorrect !== "boolean") {
        return errorResponse(
          `Question ${index + 1}, option ${optionIndex + 1} has invalid correct-answer value.`,
          400,
        );
      }

      options.push({
        text: option.text.trim(),
        isCorrect: option.isCorrect === true,
        position: optionIndex,
      });
    }

    const correctCount = options.filter((option) => option.isCorrect).length;

    if (type === "MCQ_SINGLE" && correctCount !== 1) {
      return errorResponse(
        `Question ${index + 1} must have exactly one teacher-selected correct option.`,
        400,
      );
    }

    if (type === "MCQ_MULTIPLE" && correctCount < 1) {
      return errorResponse(
        `Question ${index + 1} must have at least one teacher-selected correct option.`,
        400,
      );
    }

    normalizedQuestions.push({
      type,
      prompt,
      explanation,
      marks,
      negativeMarks,
      position: index,
      isRequired,
      options,
    });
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
      .where({ id: assignment.batchId, tutorId: user.id })
      .first();

    if (!batch) {
      return errorResponse("Assignment not found.", 404);
    }

    if (batch.status !== "ACTIVE") {
      return errorResponse("Cannot review questions in an archived batch.", 400);
    }

    if (assignment.status !== "DRAFT") {
      return errorResponse("Questions can only be reviewed while the assignment is in DRAFT status.", 400);
    }

    const attachment = await db.orm.public.AssignmentAttachment
      .where({
        id: attachmentId,
        assignmentId,
        uploadedById: user.id,
        type: "QUESTION_PDF",
      })
      .first();

    if (!attachment) {
      return errorResponse("Question paper not found.", 404);
    }

    const storagePath = attachment.storagePath;

    if (
      typeof storagePath !== "string" ||
      !storagePath.startsWith(
        `assignment-question-papers/${assignmentId}/${user.id}/`,
      ) ||
      !storagePath.endsWith(".pdf")
    ) {
      return errorResponse("Invalid question paper storage path.", 400);
    }

    const job = await db.orm.public.AssignmentExtractionJob
      .where({ attachmentId })
      .first();

    if (!job || job.assignmentId !== assignmentId) {
      return errorResponse("Extraction job not found.", 404);
    }

    if (job.status !== "NEEDS_REVIEW") {
      return errorResponse(
        "This question paper is not awaiting review. Only NEEDS_REVIEW papers can be approved.",
        409,
      );
    }

    const now = Temporal.Now.instant();

    const result = await db.transaction(async (tx) => {
      const createdQuestions = [];

      for (const question of normalizedQuestions) {
        const createdQuestion = await tx.orm.public.AssignmentQuestion.create({
          id: crypto.randomUUID(),
          assignmentId,
          type: question.type,
          prompt: question.prompt,
          explanation: question.explanation,
          marks: question.marks,
          negativeMarks: question.negativeMarks,
          position: question.position,
          isRequired: question.isRequired,
          createdAt: now,
          updatedAt: now,
        });

        const createdOptions = [];

        for (const option of question.options) {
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

        createdQuestions.push({
          ...createdQuestion,
          options: createdOptions,
        });
      }

      await tx.orm.public.AssignmentExtractionJob
        .where({ id: job.id })
        .update({
          status: "APPROVED",
          reviewedById: user.id,
          reviewedAt: now,
          updatedAt: now,
        });

      return createdQuestions;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Extracted questions reviewed and approved successfully.",
        count: result.length,
        questions: result,
        extractionStatus: "APPROVED",
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT QUESTION PAPER REVIEW FAILED:", error);
    return errorResponse("Unable to approve reviewed questions.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("QUESTION PAPER REVIEW DB CLOSE FAILED:", error);
    });
  }
}
