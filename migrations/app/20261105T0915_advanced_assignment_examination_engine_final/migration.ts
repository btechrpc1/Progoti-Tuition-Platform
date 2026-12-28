#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0f632f911726d3b8c45ecdd09355c305ed912dbabf69ea0c4bbc66f0e519505b/contract';
import startContract from '../../snapshots/0f632f911726d3b8c45ecdd09355c305ed912dbabf69ea0c4bbc66f0e519505b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d6204b9ebe2d9275d73a5eba67afc99282f3394a7d48e74753e2f70381d830ce/contract';
import endContract from '../../snapshots/d6204b9ebe2d9275d73a5eba67afc99282f3394a7d48e74753e2f70381d830ce/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'assignmentAnswer',
        columns: [
          col('answerText', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('attemptId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('attemptQuestionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('feedback', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isCorrect', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('marksAwarded', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('questionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentAnswerOption',
        columns: [
          col('answerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('optionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentAttachment',
        columns: [
          col('assignmentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('bucket', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mimeType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('originalFilename', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('questionId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sizeBytes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('storagePath', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('uploadedById', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'assignmentAttachment_type_check_32f6fbc6',
            "\"type\" IN ('QUESTION_PDF', 'RESOURCE', 'QUESTION_IMAGE')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentAttempt',
        columns: [
          col('assignmentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('attemptNumber', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('expiresAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-temporal@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('maxScore', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('score', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('startedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('IN_PROGRESS'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('studentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('submittedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-temporal@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'assignmentAttempt_status_check_b4fcc1f2',
            "\"status\" IN ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentAttemptOption',
        columns: [
          col('attemptQuestionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isCorrectSnapshot', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('optionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('textSnapshot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        columns: [
          col('attemptId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('marksSnapshot', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('negativeSnapshot', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('promptSnapshot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('questionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('typeSnapshot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'assignmentAttemptQuestion_typeSnapshot_check_4e49b8a5',
            "\"typeSnapshot\" IN ('MCQ_SINGLE', 'MCQ_MULTIPLE', 'SHORT_ANSWER', 'LONG_ANSWER', 'NUMERICAL', 'IMAGE_BASED')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentExtractionJob',
        columns: [
          col('assignmentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('attachmentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('errorMessage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('extractedText', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reviewedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-temporal@1' } }),
          col('reviewedById', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'assignmentExtractionJob_status_check_d9d215d1',
            "\"status\" IN ('PENDING', 'PROCESSING', 'NEEDS_REVIEW', 'APPROVED', 'FAILED')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentQuestion',
        columns: [
          col('assignmentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('explanation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isRequired', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('marks', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('negativeMarks', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('position', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('prompt', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'assignmentQuestion_type_check_b329c087',
            "\"type\" IN ('MCQ_SINGLE', 'MCQ_MULTIPLE', 'SHORT_ANSWER', 'LONG_ANSWER', 'NUMERICAL', 'IMAGE_BASED')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignmentQuestionOption',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isCorrect', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('position', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('questionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'assignment',
        column: col('durationMinutes', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'assignment',
        column: col('maxAttempts', 'int4', {
          notNull: true,
          default: lit(1),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'assignment',
        column: col('shuffleOptions', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'assignment',
        column: col('shuffleQuestions', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAnswer',
        constraint: 'assignmentAnswer_attemptQuestionId_key',
        columns: ['attemptQuestionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAnswer',
        constraint: 'assignmentAnswer_attemptId_questionId_key',
        columns: ['attemptId', 'questionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAnswerOption',
        constraint: 'assignmentAnswerOption_answerId_optionId_key',
        columns: ['answerId', 'optionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAttachment',
        constraint: 'assignmentAttachment_storagePath_key',
        columns: ['storagePath'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAttempt',
        constraint: 'assignmentAttempt_assignmentId_studentId_attemptNumber_key',
        columns: ['assignmentId', 'studentId', 'attemptNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAttemptOption',
        constraint: 'assignmentAttemptOption_attemptQuestionId_optionId_key',
        columns: ['attemptQuestionId', 'optionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAttemptOption',
        constraint: 'assignmentAttemptOption_attemptQuestionId_position_key',
        columns: ['attemptQuestionId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        constraint: 'assignmentAttemptQuestion_attemptId_questionId_key',
        columns: ['attemptId', 'questionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        constraint: 'assignmentAttemptQuestion_attemptId_position_key',
        columns: ['attemptId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentExtractionJob',
        constraint: 'assignmentExtractionJob_attachmentId_key',
        columns: ['attachmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswer',
        index: 'assignmentAnswer_attemptId_idx_94f50eb9',
        columns: ['attemptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswer',
        index: 'assignmentAnswer_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswerOption',
        index: 'assignmentAnswerOption_answerId_idx_b6b70d29',
        columns: ['answerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswerOption',
        index: 'assignmentAnswerOption_optionId_idx_b1d5fce5',
        columns: ['optionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttachment',
        index: 'assignmentAttachment_assignmentId_createdAt_idx_ecf88dbd',
        columns: ['assignmentId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttachment',
        index: 'assignmentAttachment_assignmentId_idx_8cfb4ac4',
        columns: ['assignmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttachment',
        index: 'assignmentAttachment_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttachment',
        index: 'assignmentAttachment_uploadedById_idx_b92fad21',
        columns: ['uploadedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttempt',
        index: 'assignmentAttempt_assignmentId_idx_8cfb4ac4',
        columns: ['assignmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttempt',
        index: 'assignmentAttempt_assignmentId_status_idx_8cae306c',
        columns: ['assignmentId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttempt',
        index: 'assignmentAttempt_studentId_idx_bf255322',
        columns: ['studentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttempt',
        index: 'assignmentAttempt_studentId_status_idx_0e4b9127',
        columns: ['studentId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttemptOption',
        index: 'assignmentAttemptOption_attemptQuestionId_idx_46187d34',
        columns: ['attemptQuestionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttemptOption',
        index: 'assignmentAttemptOption_optionId_idx_b1d5fce5',
        columns: ['optionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        index: 'assignmentAttemptQuestion_attemptId_idx_94f50eb9',
        columns: ['attemptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        index: 'assignmentAttemptQuestion_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentExtractionJob',
        index: 'assignmentExtractionJob_assignmentId_idx_8cfb4ac4',
        columns: ['assignmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentExtractionJob',
        index: 'assignmentExtractionJob_assignmentId_status_idx_8cae306c',
        columns: ['assignmentId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentExtractionJob',
        index: 'assignmentExtractionJob_reviewedById_idx_e2835478',
        columns: ['reviewedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentQuestion',
        index: 'assignmentQuestion_assignmentId_idx_8cfb4ac4',
        columns: ['assignmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentQuestion',
        index: 'assignmentQuestion_assignmentId_position_idx_3dc94773',
        columns: ['assignmentId', 'position'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentQuestionOption',
        index: 'assignmentQuestionOption_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentQuestionOption',
        index: 'assignmentQuestionOption_questionId_position_idx_c9fa0f13',
        columns: ['questionId', 'position'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswer',
        foreignKey: {
          name: 'assignmentAnswer_attemptId_fkey',
          columns: ['attemptId'],
          references: { schema: 'public', table: 'assignmentAttempt', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswer',
        foreignKey: {
          name: 'assignmentAnswer_attemptQuestionId_fkey',
          columns: ['attemptQuestionId'],
          references: { schema: 'public', table: 'assignmentAttemptQuestion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswer',
        foreignKey: {
          name: 'assignmentAnswer_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'assignmentQuestion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswerOption',
        foreignKey: {
          name: 'assignmentAnswerOption_answerId_fkey',
          columns: ['answerId'],
          references: { schema: 'public', table: 'assignmentAnswer', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswerOption',
        foreignKey: {
          name: 'assignmentAnswerOption_optionId_fkey',
          columns: ['optionId'],
          references: { schema: 'public', table: 'assignmentQuestionOption', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttachment',
        foreignKey: {
          name: 'assignmentAttachment_assignmentId_fkey',
          columns: ['assignmentId'],
          references: { schema: 'public', table: 'assignment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttachment',
        foreignKey: {
          name: 'assignmentAttachment_uploadedById_fkey',
          columns: ['uploadedById'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttachment',
        foreignKey: {
          name: 'assignmentAttachment_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'assignmentQuestion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttempt',
        foreignKey: {
          name: 'assignmentAttempt_assignmentId_fkey',
          columns: ['assignmentId'],
          references: { schema: 'public', table: 'assignment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttempt',
        foreignKey: {
          name: 'assignmentAttempt_studentId_fkey',
          columns: ['studentId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttemptOption',
        foreignKey: {
          name: 'assignmentAttemptOption_attemptQuestionId_fkey',
          columns: ['attemptQuestionId'],
          references: { schema: 'public', table: 'assignmentAttemptQuestion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttemptOption',
        foreignKey: {
          name: 'assignmentAttemptOption_optionId_fkey',
          columns: ['optionId'],
          references: { schema: 'public', table: 'assignmentQuestionOption', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        foreignKey: {
          name: 'assignmentAttemptQuestion_attemptId_fkey',
          columns: ['attemptId'],
          references: { schema: 'public', table: 'assignmentAttempt', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAttemptQuestion',
        foreignKey: {
          name: 'assignmentAttemptQuestion_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'assignmentQuestion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentExtractionJob',
        foreignKey: {
          name: 'assignmentExtractionJob_assignmentId_fkey',
          columns: ['assignmentId'],
          references: { schema: 'public', table: 'assignment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentExtractionJob',
        foreignKey: {
          name: 'assignmentExtractionJob_attachmentId_fkey',
          columns: ['attachmentId'],
          references: { schema: 'public', table: 'assignmentAttachment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentExtractionJob',
        foreignKey: {
          name: 'assignmentExtractionJob_reviewedById_fkey',
          columns: ['reviewedById'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentQuestion',
        foreignKey: {
          name: 'assignmentQuestion_assignmentId_fkey',
          columns: ['assignmentId'],
          references: { schema: 'public', table: 'assignment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentQuestionOption',
        foreignKey: {
          name: 'assignmentQuestionOption_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'assignmentQuestion', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
