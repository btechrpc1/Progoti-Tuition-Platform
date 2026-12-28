import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { randomInt } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import { gradeAssignmentAttempt } from "@/lib/assignment-grading";
import { ASSIGNMENT_MATERIAL_BUCKET } from "@/lib/supabase-storage";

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

function secureShuffle<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return shuffled;
}

async function buildSafeAttemptResponse(
  tx: TransactionClient,
  attempt: unknown,
  submissionMode: "PDF_UPLOAD" | "QUESTION_BASED" = "QUESTION_BASED",
) {
  const attemptRecord = attempt as {
    id: string;
    assignmentId: string;
    attemptNumber: number;
    status: string;
    startedAt: unknown;
    expiresAt: unknown;
    submittedAt: unknown;
    maxScore: unknown;
    score?: unknown;
    feedback?: unknown;
  };

  const attemptQuestions = await tx.orm.public.AssignmentAttemptQuestion
    .where({ attemptId: attemptRecord.id })
    .all();

  attemptQuestions.sort(
    (a, b) => Number(a.position) - Number(b.position),
  );

  const questions = [];

  for (const question of attemptQuestions) {
    const options = await tx.orm.public.AssignmentAttemptOption
      .where({ attemptQuestionId: question.id })
      .all();

    options.sort(
      (a, b) => Number(a.position) - Number(b.position),
    );

    questions.push({
      id: question.id,
      questionId: question.questionId,
      type: question.typeSnapshot,
      prompt: question.promptSnapshot,
      marks: question.marksSnapshot,
      negativeMarks: question.negativeSnapshot,
      position: question.position,
      options: options.map((option) => ({
        id: option.id,
        optionId: option.optionId,
        text: option.textSnapshot,
        position: option.position,
      })),
    });
  }

  return {
    id: attemptRecord.id,
    assignmentId: attemptRecord.assignmentId,
    attemptNumber: attemptRecord.attemptNumber,
    status: attemptRecord.status,
    startedAt: attemptRecord.startedAt,
    expiresAt: attemptRecord.expiresAt,
    submittedAt: attemptRecord.submittedAt,
    maxScore: attemptRecord.maxScore,
    score: attemptRecord.score ?? null,
    feedback: attemptRecord.feedback ?? null,
    submissionMode,
    questions,
  };
}

export async function POST(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "STUDENT") {
    return errorResponse(
      "Only students can start examination attempts.",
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

    const result = await db.transaction(async (tx) => {
      const assignment = await tx.orm.public.Assignment
        .where({ id: assignmentId })
        .first();

      if (!assignment || assignment.status !== "PUBLISHED") {
        return { kind: "NOT_FOUND" as const };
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

      const questionPaperAttachments = await tx.orm.public.AssignmentAttachment
        .where({
          assignmentId,
          type: "QUESTION_PDF",
          bucket: ASSIGNMENT_MATERIAL_BUCKET,
        })
        .all();

      const isPdfBased = questionPaperAttachments.length > 0;

      const attempts = await tx.orm.public.AssignmentAttempt
        .where({
          assignmentId,
          studentId: user.id,
        })
        .all();

      const now = Temporal.Now.instant();

      const deadlinePassed =
        assignment.dueAt != null &&
        Temporal.Instant.compare(
          Temporal.Instant.from(String(assignment.dueAt)),
          now,
        ) <= 0;

      const existingAttempt = attempts.find(
        (attempt) => attempt.status === "IN_PROGRESS",
      );

      if (existingAttempt) {
        const attemptExpired =
          existingAttempt.expiresAt != null &&
          Temporal.Instant.compare(
            Temporal.Instant.from(String(existingAttempt.expiresAt)),
            now,
          ) <= 0;

        if (deadlinePassed || attemptExpired) {
          if (typeof existingAttempt.id !== "string") {
            throw new Error("Invalid examination attempt id.");
          }

          await tx.orm.public.AssignmentAttempt
            .where({
              id: existingAttempt.id,
              assignmentId,
              studentId: user.id,
            })
            .update({
              status: "AUTO_SUBMITTED",
              submittedAt: now,
              ...(isPdfBased ? { maxScore: Number(assignment.maxMarks), score: null } : {}),
              updatedAt: now,
            });

          if (!isPdfBased) {
            await gradeAssignmentAttempt(
              tx,
              existingAttempt.id,
              "AUTO_SUBMITTED",
              new Date(now.epochMilliseconds),
            );
          }

          return { kind: "EXPIRED" as const };
        }

        return {
          kind: "OK" as const,
          resumed: true,
          attempt: await buildSafeAttemptResponse(
            tx,
            existingAttempt,
            isPdfBased ? "PDF_UPLOAD" : "QUESTION_BASED",
          ),
        };
      }

      if (deadlinePassed) {
        return { kind: "DEADLINE_PASSED" as const };
      }

      const maxAttempts = Number(assignment.maxAttempts);

      if (
        !Number.isInteger(maxAttempts) ||
        maxAttempts < 1 ||
        attempts.length >= maxAttempts
      ) {
        return { kind: "ATTEMPTS_EXHAUSTED" as const };
      }

      let questions = await tx.orm.public.AssignmentQuestion
        .where({ assignmentId })
        .all();

      if (questions.length === 0 && !isPdfBased) {
        return { kind: "NO_QUESTIONS" as const };
      }

      questions.sort(
        (a, b) => Number(a.position) - Number(b.position),
      );

      if (assignment.shuffleQuestions) {
        questions = secureShuffle(questions);
      }

      const totalMarks = isPdfBased
        ? Number(assignment.maxMarks)
        : questions.reduce(
            (total, question) => total + Number(question.marks),
            0,
          );

      if (!Number.isInteger(totalMarks) || totalMarks < 1) {
        throw new Error("Assignment maximum marks must be a positive integer.");
      }

      const durationMinutes =
        assignment.durationMinutes === null ||
        assignment.durationMinutes === undefined
          ? null
          : Number(assignment.durationMinutes);

      let expiresAt: Temporal.Instant | null = durationMinutes
        ? now.add({ minutes: durationMinutes })
        : null;

      if (assignment.dueAt) {
        const dueAtInstant = Temporal.Instant.from(
          String(assignment.dueAt),
        );

        if (
          expiresAt === null ||
          Temporal.Instant.compare(dueAtInstant, expiresAt) < 0
        ) {
          expiresAt = dueAtInstant;
        }
      }

      const attemptNumber = attempts.length + 1;
      const attemptId = crypto.randomUUID();

      const attempt = await tx.orm.public.AssignmentAttempt.create({
        id: attemptId,
        assignmentId,
        studentId: user.id,
        attemptNumber,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
        submittedAt: null,
        score: null,
        maxScore: totalMarks,
        createdAt: now,
        updatedAt: now,
      });

      for (
        let questionIndex = 0;
        questionIndex < questions.length;
        questionIndex += 1
      ) {
        const question = questions[questionIndex];
        const attemptQuestionId = crypto.randomUUID();

        const attemptQuestion =
          await tx.orm.public.AssignmentAttemptQuestion.create({
            id: attemptQuestionId,
            attemptId,
            questionId: question.id,
            position: questionIndex,
            promptSnapshot: question.prompt,
            typeSnapshot: question.type,
            marksSnapshot: question.marks,
            negativeSnapshot: question.negativeMarks,
            createdAt: now,
          });

        let options = await tx.orm.public.AssignmentQuestionOption
          .where({ questionId: question.id })
          .all();

        options.sort(
          (a, b) => Number(a.position) - Number(b.position),
        );

        if (assignment.shuffleOptions) {
          options = secureShuffle(options);
        }

        for (
          let optionIndex = 0;
          optionIndex < options.length;
          optionIndex += 1
        ) {
          const option = options[optionIndex];

          await tx.orm.public.AssignmentAttemptOption.create({
            id: crypto.randomUUID(),
            attemptQuestionId: attemptQuestion.id,
            optionId: option.id,
            position: optionIndex,
            textSnapshot: option.text,
            isCorrectSnapshot: option.isCorrect,
          });
        }
      }

      return {
        kind: "OK" as const,
        resumed: false,
        attempt: await buildSafeAttemptResponse(
          tx,
          attempt,
          isPdfBased ? "PDF_UPLOAD" : "QUESTION_BASED",
        ),
      };
    });

    if (result.kind !== "OK") {
      switch (result.kind) {
        case "NOT_FOUND":
          return errorResponse("Published assignment not found.", 404);
        case "UNAVAILABLE":
          return errorResponse("Assignment is unavailable.", 404);
        case "FORBIDDEN":
          return errorResponse("Active batch enrollment is required.", 403);
        case "DEADLINE_PASSED":
          return errorResponse("The assignment deadline has passed.", 400);
        case "EXPIRED":
          return errorResponse(
            "The examination time has expired. Your attempt was auto-submitted.",
            409,
          );
        case "ATTEMPTS_EXHAUSTED":
          return errorResponse("Maximum examination attempts reached.", 409);
        case "NO_QUESTIONS":
          return errorResponse("This assignment has no questions.", 409);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: result.resumed
          ? "Existing examination attempt resumed."
          : "Examination attempt started successfully.",
        resumed: result.resumed,
        attempt: result.attempt,
      },
      {
        status: result.resumed ? 200 : 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ASSIGNMENT ATTEMPT START FAILED:", error);
    return errorResponse(
      "Unable to start examination attempt.",
      500,
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ASSIGNMENT ATTEMPT DB CLOSE FAILED:", error);
    });
  }
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return errorResponse("Unauthorized.", 401);
  }

  if (user.role !== "TUTOR" && user.role !== "STUDENT") {
    return errorResponse("You cannot view examination attempts.", 403);
  }

  const { assignmentId: rawAssignmentId } = await params;
  const assignmentId = rawAssignmentId?.trim() ?? "";

  if (!assignmentId || assignmentId.length > 128) {
    return errorResponse("A valid assignment id is required.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    if (user.role === "STUDENT") {
      const studentResult = await db.transaction(async (tx) => {
        const assignment = await tx.orm.public.Assignment
          .where({ id: assignmentId })
          .first();

        if (!assignment || assignment.status !== "PUBLISHED") {
          return { kind: "NOT_FOUND" as const };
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

        const questionPapers = await tx.orm.public.AssignmentAttachment
          .where({
            assignmentId,
            type: "QUESTION_PDF",
            bucket: ASSIGNMENT_MATERIAL_BUCKET,
          })
          .all();

        const submissionMode = questionPapers.length > 0
          ? "PDF_UPLOAD" as const
          : "QUESTION_BASED" as const;

        const ownAttempts = await tx.orm.public.AssignmentAttempt
          .where({
            assignmentId,
            studentId: user.id,
          })
          .all();

        ownAttempts.sort(
          (a, b) => Number(b.attemptNumber) - Number(a.attemptNumber),
        );

        const safeAttempts = [];

        for (const attempt of ownAttempts) {
          const safeAttempt = await buildSafeAttemptResponse(
            tx,
            attempt,
            submissionMode,
          );

          const answerSheets = submissionMode === "PDF_UPLOAD"
            ? await tx.orm.public.AssignmentAnswerAttachment
                .where({
                  attemptId: attempt.id,
                  uploadedById: user.id,
                  bucket: ASSIGNMENT_MATERIAL_BUCKET,
                })
                .all()
            : [];

          safeAttempts.push({
            ...safeAttempt,
            score: attempt.score ?? null,
            feedback: attempt.feedback ?? null,
            hasUploadedAnswerSheet: answerSheets.length > 0,
          });
        }

        return {
          kind: "OK" as const,
          attempts: safeAttempts,
          attempt: safeAttempts[0] ?? null,
        };
      });

      if (studentResult.kind === "NOT_FOUND") {
        return errorResponse("Published assignment not found.", 404);
      }

      if (studentResult.kind === "UNAVAILABLE") {
        return errorResponse("Assignment is unavailable.", 403);
      }

      if (studentResult.kind === "FORBIDDEN") {
        return errorResponse("Active batch enrollment is required.", 403);
      }

      return NextResponse.json(
        {
          success: true,
          attempt: studentResult.attempt,
          attempts: studentResult.attempts,
        },
        {
          headers: { "Cache-Control": "private, no-store" },
        },
      );
    }

    const result = await db.transaction(async (tx) => {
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
        return { kind: "FORBIDDEN" as const };
      }

      if (batch.status !== "ACTIVE") {
        return { kind: "UNAVAILABLE" as const };
      }

      const pdfAttachments = await tx.orm.public.AssignmentAttachment
        .where({
          assignmentId,
          type: "QUESTION_PDF",
          bucket: ASSIGNMENT_MATERIAL_BUCKET,
        })
        .all();

      const isPdfBased = pdfAttachments.length > 0;

      const allAttempts = await tx.orm.public.AssignmentAttempt
        .where({ assignmentId })
        .all();

      const attempts = allAttempts
        .filter((attempt) =>
          ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED"].includes(
            String(attempt.status),
          ),
        )
        .sort(
          (a, b) =>
            new Date(String(b.submittedAt ?? b.createdAt)).getTime() -
            new Date(String(a.submittedAt ?? a.createdAt)).getTime(),
        );

      const reviews = [];

      for (const attempt of attempts) {
        const student = await tx.orm.public.User
          .where({ id: attempt.studentId })
          .first();

        const attemptQuestions = await tx.orm.public.AssignmentAttemptQuestion
          .where({ attemptId: attempt.id })
          .all();

        const answers = await tx.orm.public.AssignmentAnswer
          .where({ attemptId: attempt.id })
          .all();

        const answerSheets = await tx.orm.public.AssignmentAnswerAttachment
          .where({
            attemptId: attempt.id,
            uploadedById: attempt.studentId,
            bucket: ASSIGNMENT_MATERIAL_BUCKET,
          })
          .all();

        const hasUploadedAnswerSheet = answerSheets.length > 0;

        const answerByQuestionId = new Map(
          answers.map((answer) => [
            answer.attemptQuestionId,
            answer,
          ]),
        );

        const manualQuestions = attemptQuestions
          .filter((question) =>
            [
              "SHORT_ANSWER",
              "LONG_ANSWER",
              "NUMERICAL",
              "IMAGE_BASED",
            ].includes(String(question.typeSnapshot)),
          )
          .sort((a, b) => Number(a.position) - Number(b.position));

        const questions = manualQuestions.map((question) => {
          const answer = answerByQuestionId.get(question.id);
          const answerText =
            typeof answer?.answerText === "string"
              ? answer.answerText
              : "";

          const hasWrittenAnswer = Boolean(answerText.trim());

          return {
            answerId: answer?.id ?? null,
            attemptQuestionId: question.id,
            type: question.typeSnapshot,
            prompt: question.promptSnapshot,
            answerText,
            maxMarks: question.marksSnapshot,
            marksAwarded: answer?.marksAwarded ?? null,
            feedback: answer?.feedback ?? null,
            pendingReview:
              (hasWrittenAnswer || hasUploadedAnswerSheet) &&
              answer?.marksAwarded == null,
          };
        });

        const questionPendingReviews = questions.filter(
          (question) => question.pendingReview,
        ).length;

        const pendingManualReviews = isPdfBased
          ? (hasUploadedAnswerSheet && attempt.status !== "EVALUATED" ? 1 : 0)
          : questionPendingReviews;

        reviews.push({
          id: attempt.id,
          student: student
            ? {
                id: student.id,
                name: student.name,
                email: student.email,
              }
            : null,
          attemptNumber: attempt.attemptNumber,
          status: attempt.status,
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          score: attempt.status === "EVALUATED" ? attempt.score : null,
          maxScore: attempt.maxScore,
          feedback: attempt.feedback ?? null,
          submissionMode: isPdfBased ? "PDF_UPLOAD" : "QUESTION_BASED",
          hasUploadedAnswerSheet,
          pendingManualReviews,
          questions,
        });
      }

      return {
        kind: "OK" as const,
        attempts: reviews,
      };
    });

    if (result.kind === "NOT_FOUND") {
      return errorResponse("Assignment not found.", 404);
    }

    if (result.kind === "FORBIDDEN") {
      return errorResponse("You cannot view attempts for this assignment.", 403);
    }

    if (result.kind === "UNAVAILABLE") {
      return errorResponse("Assignment batch is unavailable.", 403);
    }

    return NextResponse.json(
      {
        success: true,
        attempts: result.attempts,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("TUTOR EXAMINATION ATTEMPTS FETCH FAILED:", error);
    return errorResponse(
      "Unable to load examination attempts.",
      500,
    );
  } finally {
    await db.close().catch((error) => {
      console.error("TUTOR EXAMINATION ATTEMPTS DB CLOSE FAILED:", error);
    });
  }
}
