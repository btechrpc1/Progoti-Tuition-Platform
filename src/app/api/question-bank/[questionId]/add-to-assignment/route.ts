import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

type RouteContext = {
  params: Promise<{ questionId: string }>;
};

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can add bank questions to assignments.", 403);
  }

  const { questionId: rawId } = await params;
  const questionId = rawId?.trim() ?? "";

  if (!questionId || questionId.length > 128) {
    return errorResponse("A valid question id is required.", 400);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return errorResponse("Request body must be a JSON object.", 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const assignmentId =
    typeof body.assignmentId === "string" ? body.assignmentId.trim() : "";

  if (!assignmentId || assignmentId.length > 128) {
    return errorResponse("A valid assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const bankQuestion = await tx.orm.public.TutorQuestionBankItem
        .where({ id: questionId, tutorId: user.id })
        .first();

      if (!bankQuestion) return { kind: "BANK_NOT_FOUND" as const };

      const assignment = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!assignment) return { kind: "ASSIGNMENT_NOT_FOUND" as const };

      const batch = await tx.orm.public.Batch
        .where({ id: assignment.batchId, tutorId: user.id })
        .first();

      if (!batch) return { kind: "ASSIGNMENT_NOT_FOUND" as const };
      if (batch.status !== "ACTIVE") return { kind: "INACTIVE_BATCH" as const };
      if (assignment.status !== "DRAFT") return { kind: "NOT_DRAFT" as const };

      const existingQuestions = await tx.orm.public.AssignmentQuestion
        .where({ assignmentId })
        .all() as unknown as Array<{ position: number }>;

      const nextPosition = existingQuestions.reduce(
        (maximum, item) => Math.max(maximum, Number(item.position) || 0),
        -1,
      ) + 1;

      const bankOptions = await tx.orm.public.TutorQuestionBankOption
        .where({ questionId })
        .all() as unknown as Array<{
          text: string;
          isCorrect: boolean;
          position: number;
        }>;

      bankOptions.sort((a, b) => Number(a.position) - Number(b.position));

      const now = Temporal.Now.instant();

      const createdQuestion = await tx.orm.public.AssignmentQuestion.create({
        id: crypto.randomUUID(),
        assignmentId,
        type: bankQuestion.type,
        prompt: bankQuestion.prompt,
        explanation: bankQuestion.explanation,
        marks: bankQuestion.marks,
        negativeMarks: bankQuestion.negativeMarks,
        position: nextPosition,
        isRequired: true,
        createdAt: now,
        updatedAt: now,
      });

      const copiedOptions = [];

      for (const option of bankOptions) {
        copiedOptions.push(
          await tx.orm.public.AssignmentQuestionOption.create({
            id: crypto.randomUUID(),
            questionId: createdQuestion.id,
            text: option.text,
            isCorrect: option.isCorrect,
            position: option.position,
            createdAt: now,
          }),
        );
      }

      return {
        kind: "OK" as const,
        question: { ...createdQuestion, options: copiedOptions },
      };
    });

    if (result.kind === "BANK_NOT_FOUND") {
      return errorResponse("Question bank item not found.", 404);
    }
    if (result.kind === "ASSIGNMENT_NOT_FOUND") {
      return errorResponse("Assignment not found.", 404);
    }
    if (result.kind === "INACTIVE_BATCH") {
      return errorResponse("Cannot add questions to an archived batch.", 400);
    }
    if (result.kind === "NOT_DRAFT") {
      return errorResponse("Questions can only be added while the assignment is in DRAFT status.", 400);
    }

    return NextResponse.json(
      {
        success: true,
        message: "A separate copy of the bank question was added to the assignment.",
        question: result.question,
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("QUESTION BANK ADD TO ASSIGNMENT FAILED:", error);
    return errorResponse("Unable to add question to assignment.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("QUESTION BANK ADD TO ASSIGNMENT DB CLOSE FAILED:", error);
    });
  }
}
