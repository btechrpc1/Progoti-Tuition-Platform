import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

type RouteContext = {
  params: Promise<{ assignmentId: string }>;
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

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "STUDENT") {
    return errorResponse(
      "Only students can access this question endpoint.",
      403,
    );
  }

  const { assignmentId: rawAssignmentId } = await params;
  const assignmentId = rawAssignmentId?.trim() ?? "";

  if (!assignmentId || assignmentId.length > 128) {
    return errorResponse("A valid assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const assignment = await db.orm.public.Assignment
      .where({ id: assignmentId })
      .first();

    if (!assignment || assignment.status !== "PUBLISHED") {
      return errorResponse("Published assignment not found.", 404);
    }

    const batch = await db.orm.public.Batch
      .where({ id: assignment.batchId })
      .first();

    if (!batch || batch.status !== "ACTIVE") {
      return errorResponse("Assignment is unavailable.", 404);
    }

    const enrollment = await db.orm.public.BatchStudent
      .where({
        batchId: assignment.batchId,
        studentId: user.id,
        status: "ACTIVE",
      })
      .first();

    if (!enrollment) {
      return errorResponse(
        "Active batch enrollment is required.",
        403,
      );
    }

    const questions = await db.orm.public.AssignmentQuestion
      .where({ assignmentId })
      .all();

    questions.sort(
      (a, b) => Number(a.position) - Number(b.position),
    );

    const safeQuestions = [];

    for (const question of questions) {
      const options = await db.orm.public.AssignmentQuestionOption
        .where({ questionId: question.id })
        .all();

      options.sort(
        (a, b) => Number(a.position) - Number(b.position),
      );

      safeQuestions.push({
        id: question.id,
        type: question.type,
        prompt: question.prompt,
        marks: question.marks,
        negativeMarks: question.negativeMarks,
        position: question.position,
        isRequired: question.isRequired,
        options: options.map((option) => ({
          id: option.id,
          text: option.text,
          position: option.position,
        })),
      });
    }

    return NextResponse.json(
      {
        success: true,
        assignment: {
          id: assignment.id,
          title: assignment.title,
          description: assignment.description,
          dueAt: assignment.dueAt,
          maxMarks: assignment.maxMarks,
          durationMinutes: assignment.durationMinutes,
          maxAttempts: assignment.maxAttempts,
          shuffleQuestions: assignment.shuffleQuestions,
          shuffleOptions: assignment.shuffleOptions,
        },
        count: safeQuestions.length,
        questions: safeQuestions,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("STUDENT ASSIGNMENT QUESTIONS GET FAILED:", error);
    return errorResponse(
      "Unable to load assignment questions.",
      500,
    );
  } finally {
    await db.close().catch((error) => {
      console.error(
        "STUDENT ASSIGNMENT QUESTIONS DB CLOSE FAILED:",
        error,
      );
    });
  }
}
