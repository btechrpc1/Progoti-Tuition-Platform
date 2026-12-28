#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1c3e4033226a4e10cda114c15dff931b6b368cf527cd8caef941c6610cc885e0/contract';
import endContract from '../../snapshots/1c3e4033226a4e10cda114c15dff931b6b368cf527cd8caef941c6610cc885e0/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d6204b9ebe2d9275d73a5eba67afc99282f3394a7d48e74753e2f70381d830ce/contract';
import startContract from '../../snapshots/d6204b9ebe2d9275d73a5eba67afc99282f3394a7d48e74753e2f70381d830ce/contract.json' with { type: 'json' };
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
        table: 'tutorQuestionBankItem',
        columns: [
          col('className', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('difficulty', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('explanation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
          col('prompt', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('subject', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('topic', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('tutorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
            'tutorQuestionBankItem_type_check_b329c087',
            "\"type\" IN ('MCQ_SINGLE', 'MCQ_MULTIPLE', 'SHORT_ANSWER', 'LONG_ANSWER', 'NUMERICAL', 'IMAGE_BASED')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'tutorQuestionBankOption',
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
      this.createIndex({
        schema: 'public',
        table: 'tutorQuestionBankItem',
        index: 'tutorQuestionBankItem_tutorId_createdAt_idx_80deb345',
        columns: ['tutorId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorQuestionBankItem',
        index: 'tutorQuestionBankItem_tutorId_idx_b1180547',
        columns: ['tutorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorQuestionBankItem',
        index: 'tutorQuestionBankItem_tutorId_subject_className_idx_3c94439c',
        columns: ['tutorId', 'subject', 'className'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorQuestionBankItem',
        index: 'tutorQuestionBankItem_tutorId_topic_idx_4313b774',
        columns: ['tutorId', 'topic'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorQuestionBankOption',
        index: 'tutorQuestionBankOption_questionId_idx_fdb42076',
        columns: ['questionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorQuestionBankOption',
        index: 'tutorQuestionBankOption_questionId_position_idx_c9fa0f13',
        columns: ['questionId', 'position'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorQuestionBankItem',
        foreignKey: {
          name: 'tutorQuestionBankItem_tutorId_fkey',
          columns: ['tutorId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorQuestionBankOption',
        foreignKey: {
          name: 'tutorQuestionBankOption_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'tutorQuestionBankItem', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
