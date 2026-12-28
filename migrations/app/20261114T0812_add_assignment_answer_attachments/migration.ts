#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1c3e4033226a4e10cda114c15dff931b6b368cf527cd8caef941c6610cc885e0/contract';
import startContract from '../../snapshots/1c3e4033226a4e10cda114c15dff931b6b368cf527cd8caef941c6610cc885e0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7af2919d7f8da633c69cf0ae966a2d4492e33fd18ad245b6661b3e15cfbc2852/contract';
import endContract from '../../snapshots/7af2919d7f8da633c69cf0ae966a2d4492e33fd18ad245b6661b3e15cfbc2852/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        columns: [
          col('answerId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('attemptId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('bucket', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mimeType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('originalFilename', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sizeBytes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('storagePath', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('uploadedById', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        constraint: 'assignmentAnswerAttachment_storagePath_key',
        columns: ['storagePath'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        index: 'assignmentAnswerAttachment_answerId_idx_b6b70d29',
        columns: ['answerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        index: 'assignmentAnswerAttachment_attemptId_createdAt_idx_29f65262',
        columns: ['attemptId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        index: 'assignmentAnswerAttachment_attemptId_idx_94f50eb9',
        columns: ['attemptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        index: 'assignmentAnswerAttachment_uploadedById_idx_b92fad21',
        columns: ['uploadedById'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        foreignKey: {
          name: 'assignmentAnswerAttachment_attemptId_fkey',
          columns: ['attemptId'],
          references: { schema: 'public', table: 'assignmentAttempt', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignmentAnswerAttachment',
        foreignKey: {
          name: 'assignmentAnswerAttachment_answerId_fkey',
          columns: ['answerId'],
          references: { schema: 'public', table: 'assignmentAnswer', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
