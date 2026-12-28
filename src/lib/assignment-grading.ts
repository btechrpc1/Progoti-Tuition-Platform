import { createDb } from "@/lib/db";
import { ASSIGNMENT_MATERIAL_BUCKET } from "@/lib/supabase-storage";

type TransactionClient = Parameters<
  Parameters<ReturnType<typeof createDb>["transaction"]>[0]
>[0];

type GradingResult = {
  status: "SUBMITTED" | "AUTO_SUBMITTED" | "EVALUATED";
  score: number | null;
  maxScore: number;
  pendingManualReviews: number;
};

const MCQ_TYPES = new Set([
  "MCQ_SINGLE",
  "MCQ_MULTIPLE",
]);

const MANUAL_TYPES = new Set([
  "SHORT_ANSWER",
  "LONG_ANSWER",
  "NUMERICAL",
  "IMAGE_BASED",
]);

export async function gradeAssignmentAttempt(
  tx: TransactionClient,
  attemptId: string,
  submittedStatus: "SUBMITTED" | "AUTO_SUBMITTED",
  now: Date,
): Promise<GradingResult> {
  const attempt = await tx.orm.public.AssignmentAttempt
    .where({ id: attemptId })
    .first();

  if (!attempt) {
    throw new Error("Attempt not found during grading.");
  }

  const assignment = await tx.orm.public.Assignment
    .where({ id: attempt.assignmentId })
    .first();

  if (
    !assignment ||
    typeof assignment.maxMarks !== "number" ||
    !Number.isInteger(assignment.maxMarks) ||
    assignment.maxMarks < 1
  ) {
    throw new Error("Invalid assignment maximum marks.");
  }

  const questions = await tx.orm.public.AssignmentAttemptQuestion
    .where({ attemptId })
    .all();

  const answers = await tx.orm.public.AssignmentAnswer
    .where({ attemptId })
    .all();

  const answerSheets = await tx.orm.public.AssignmentAnswerAttachment
    .where({
      attemptId,
      uploadedById: attempt.studentId,
      bucket: ASSIGNMENT_MATERIAL_BUCKET,
    })
    .all();

  const hasUploadedAnswerSheet = answerSheets.length > 0;

  const answerByQuestion = new Map(
    answers.map((answer) => [answer.attemptQuestionId, answer]),
  );

  let score = 0;
  let pendingManualReviews = 0;

  for (const question of questions) {
    const answer = answerByQuestion.get(question.id);
    const questionType = question.typeSnapshot;
    const marksSnapshot = question.marksSnapshot;
    const negativeSnapshot = question.negativeSnapshot;

    if (
      typeof questionType !== "string" ||
      typeof marksSnapshot !== "number" ||
      !Number.isInteger(marksSnapshot) ||
      marksSnapshot < 1 ||
      typeof negativeSnapshot !== "number" ||
      !Number.isInteger(negativeSnapshot) ||
      negativeSnapshot < 0 ||
      negativeSnapshot > marksSnapshot
    ) {
      throw new Error("Invalid attempt question snapshot.");
    }

    if (MCQ_TYPES.has(questionType)) {
      const options = await tx.orm.public.AssignmentAttemptOption
        .where({ attemptQuestionId: question.id })
        .all();

      const selectedRecords = answer
        ? await tx.orm.public.AssignmentAnswerOption
            .where({ answerId: answer.id })
            .all()
        : [];

      const correctIds = options
        .filter((option) => option.isCorrectSnapshot)
        .map((option) => option.optionId)
        .sort();

      const selectedIds = selectedRecords
        .map((record) => record.optionId)
        .sort();

      const isAnswered = selectedIds.length > 0;

      const isCorrect =
        isAnswered &&
        correctIds.length === selectedIds.length &&
        correctIds.every((id, index) => id === selectedIds[index]);

      const marksAwarded = !isAnswered
        ? 0
        : isCorrect
          ? marksSnapshot
          : -negativeSnapshot;

      if (answer) {
        await tx.orm.public.AssignmentAnswer
          .where({ id: answer.id, attemptId })
          .update({
            marksAwarded,
            isCorrect,
            feedback: null,
            updatedAt: now,
          });
      } else {
        await tx.orm.public.AssignmentAnswer.create({
          id: crypto.randomUUID(),
          attemptId,
          attemptQuestionId: question.id,
          questionId: question.questionId,
          answerText: null,
          marksAwarded,
          isCorrect: false,
          feedback: null,
          createdAt: now,
          updatedAt: now,
        });
      }

      score += marksAwarded;
      continue;
    }

    if (MANUAL_TYPES.has(questionType)) {
      const hasWrittenAnswer = typeof answer?.answerText === "string" && Boolean(answer.answerText.trim());

      if (hasWrittenAnswer || hasUploadedAnswerSheet) {
        if (answer && typeof answer.marksAwarded === "number") {
          if (
            !Number.isInteger(answer.marksAwarded) ||
            answer.marksAwarded < 0 ||
            answer.marksAwarded > marksSnapshot
          ) {
            throw new Error("Invalid manually awarded marks.");
          }

          score += answer.marksAwarded;
        } else {
          pendingManualReviews += 1;

          if (answer && !hasWrittenAnswer && answer.marksAwarded !== null) {
            await tx.orm.public.AssignmentAnswer
              .where({ id: answer.id, attemptId })
              .update({
                marksAwarded: null,
                isCorrect: false,
                feedback: null,
                updatedAt: now,
              });
          } else if (!answer) {
            await tx.orm.public.AssignmentAnswer.create({
              id: crypto.randomUUID(),
              attemptId,
              attemptQuestionId: question.id,
              questionId: question.questionId,
              answerText: null,
              marksAwarded: null,
              isCorrect: false,
              feedback: null,
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        continue;
      }

      if (answer) {
        await tx.orm.public.AssignmentAnswer
          .where({ id: answer.id, attemptId })
          .update({
            marksAwarded: 0,
            isCorrect: false,
            feedback: null,
            updatedAt: now,
          });
      } else {
        await tx.orm.public.AssignmentAnswer.create({
          id: crypto.randomUUID(),
          attemptId,
          attemptQuestionId: question.id,
          questionId: question.questionId,
          answerText: null,
          marksAwarded: 0,
          isCorrect: false,
          feedback: null,
          createdAt: now,
          updatedAt: now,
        });
      }

      continue;
    }

    throw new Error(`Unsupported question type: ${questionType}`);
  }

  const finalScore = Math.max(0, score);
  const finalStatus = pendingManualReviews === 0
    ? "EVALUATED"
    : submittedStatus;

  await tx.orm.public.AssignmentAttempt
    .where({ id: attemptId })
    .update({
      status: finalStatus,
      score: pendingManualReviews === 0 ? finalScore : null,
      maxScore: assignment.maxMarks,
      updatedAt: now,
    });

  return {
    status: finalStatus,
    score: pendingManualReviews === 0 ? finalScore : null,
    maxScore: assignment.maxMarks,
    pendingManualReviews,
  };
}
