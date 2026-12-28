import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "STUDENT") {
    return errorResponse("Only students can submit assignments.", 403);
  }

  let body: { assignmentId?: unknown; answerText?: unknown };

  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return errorResponse("Request body must be a JSON object.", 400);
    }
    body = parsed as typeof body;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const assignmentId = String(body.assignmentId ?? "").trim();
  if (!assignmentId) {
    return errorResponse("Assignment id is required.", 400);
  }

  if (typeof body.answerText !== "string" || !body.answerText.trim()) {
    return errorResponse("A non-empty answerText is required.", 400);
  }

  const answerText = body.answerText.trim();
  if (answerText.length > 20000) {
    return errorResponse("Answer must be 20000 characters or fewer.", 400);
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
      return errorResponse("Assignment submissions are unavailable because this batch is archived.", 403);
    }

    const enrollment = await db.orm.public.BatchStudent
      .where({
        batchId: assignment.batchId,
        studentId: user.id,
        status: "ACTIVE",
      })
      .first();

    if (!enrollment) {
      return errorResponse("Active enrollment in this batch is required.", 403);
    }

    if (assignment.dueAt) {
      let deadline: Temporal.Instant;

      try {
        deadline = Temporal.Instant.from(String(assignment.dueAt));
      } catch (error) {
        console.error("INVALID ASSIGNMENT DEADLINE:", error);
        return errorResponse("Assignment deadline is invalid.", 500);
      }

      if (Temporal.Instant.compare(deadline, Temporal.Now.instant()) < 0) {
        return errorResponse("The assignment deadline has passed.", 400);
      }
    }

    const existing = await db.orm.public.AssignmentSubmission
      .where({ assignmentId, studentId: user.id })
      .first();

    const now = Temporal.Now.instant();

    if (existing) {
      const submission = await db.orm.public.AssignmentSubmission
        .where({ id: existing.id, assignmentId, studentId: user.id })
        .update({
          answerText,
          submittedAt: now,
          marksAwarded: null,
          feedback: null,
          reviewedAt: null,
          updatedAt: now,
        });

      return NextResponse.json({
        success: true,
        message: "Submission updated successfully.",
        submission,
      });
    }

    const submission = await db.orm.public.AssignmentSubmission.create({
      assignmentId,
      studentId: user.id,
      answerText,
      submittedAt: now,
      marksAwarded: null,
      feedback: null,
      reviewedAt: null,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Assignment submitted successfully.",
        submission,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const errorCode =
      error !== null &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : undefined;

    if (errorCode === "P2002") {
      return errorResponse(
        "A submission already exists. Reload and try again.",
        409
      );
    }

    console.error("ASSIGNMENT SUBMISSION FAILED:", error);
    return errorResponse("Unable to submit assignment.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT SUBMISSION DB CLOSE FAILED:", error);
    });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can review submissions.", 403);
  }

  let body: {
    submissionId?: unknown;
    marksAwarded?: unknown;
    feedback?: unknown;
  };

  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return errorResponse("Request body must be a JSON object.", 400);
    }
    body = parsed as typeof body;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const submissionId = String(body.submissionId ?? "").trim();
  if (!submissionId) {
    return errorResponse("Submission id is required.", 400);
  }

  const marksAwarded = body.marksAwarded;
  if (
    typeof marksAwarded !== "number" ||
    !Number.isInteger(marksAwarded) ||
    marksAwarded < 0
  ) {
    return errorResponse("marksAwarded must be a non-negative integer.", 400);
  }

  if (
    body.feedback !== undefined &&
    body.feedback !== null &&
    typeof body.feedback !== "string"
  ) {
    return errorResponse("feedback must be a string or null.", 400);
  }

  const feedback = typeof body.feedback === "string"
    ? body.feedback.trim() || null
    : null;

  if (feedback && feedback.length > 5000) {
    return errorResponse("Feedback must be 5000 characters or fewer.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const submission = await db.orm.public.AssignmentSubmission
      .where({ id: submissionId })
      .first();

    if (!submission) {
      return errorResponse("Submission not found.", 404);
    }

    if (!submission.submittedAt) {
      return errorResponse("This assignment has not been submitted yet.", 400);
    }

    const assignment = await db.orm.public.Assignment
      .where({ id: submission.assignmentId })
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
      return errorResponse("You cannot review submissions for this batch.", 403);
    }

    const maxMarks = assignment.maxMarks;

    if (
      typeof maxMarks !== "number" ||
      !Number.isInteger(maxMarks) ||
      maxMarks < 1 ||
      maxMarks > 100000
    ) {
      return errorResponse("Assignment maximum marks are invalid.", 500);
    }

    if (marksAwarded > maxMarks) {
      return errorResponse(
        `Marks cannot exceed the maximum of ${maxMarks}.`,
        400
      );
    }

    const now = Temporal.Now.instant();

    const updated = await db.orm.public.AssignmentSubmission
      .where({ id: submissionId })
      .update({
        marksAwarded,
        feedback,
        reviewedAt: now,
        updatedAt: now,
      });

    return NextResponse.json({
      success: true,
      message: "Submission reviewed successfully.",
      submission: updated,
    });
  } catch (error) {
    console.error("ASSIGNMENT REVIEW FAILED:", error);
    return errorResponse("Unable to review submission.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT REVIEW DB CLOSE FAILED:", error);
    });
  }
}

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("Unauthorized.", 401);
  if (user.role !== "TUTOR") {
    return errorResponse("Only tutors can view submissions.", 403);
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
      .where({ id: assignment.batchId, tutorId: user.id })
      .first();

    if (!batch) {
      return errorResponse("You cannot view submissions for this assignment.", 403);
    }

    const records = await db.orm.public.AssignmentSubmission
      .where({ assignmentId })
      .all();

    const studentIds = [...new Set(records.map((record) => record.studentId))];

    const students = studentIds.length > 0
      ? await db.orm.public.User
          .where((student) => student.id.in(studentIds))
          .select("id", "name", "email")
          .all()
      : [];

    const studentsById = new Map(
      students.map((student) => [student.id, student]),
    );

    const submissions = records.map((record) => {
      const student = studentsById.get(record.studentId);

      return {
        id: record.id,
        assignmentId: record.assignmentId,
        studentId: record.studentId,
        answerText: record.answerText,
        submittedAt: record.submittedAt,
        marksAwarded: record.marksAwarded,
        feedback: record.feedback,
        reviewedAt: record.reviewedAt,
        student: student
          ? { id: student.id, name: student.name, email: student.email }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      assignment: {
        id: assignment.id,
        title: assignment.title,
        maxMarks: assignment.maxMarks,
        batchId: assignment.batchId,
      },
      count: submissions.length,
      submissions,
    });
  } catch (error) {
    console.error("ASSIGNMENT SUBMISSIONS GET FAILED:", error);
    return errorResponse("Unable to load assignment submissions.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT SUBMISSIONS GET DB CLOSE FAILED:", error);
    });
  }
}
