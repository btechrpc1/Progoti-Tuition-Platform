#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/34216302505db9f6360419831e9c74c5d8b720cd3d437ab1dca84a66e5d691ba/contract';
import startContract from '../../snapshots/34216302505db9f6360419831e9c74c5d8b720cd3d437ab1dca84a66e5d691ba/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/67bdcaffc2f9bad0d7dc8b3dba904c73319384d8c34e44dfe7be82e463fd6d0f/contract';
import endContract from '../../snapshots/67bdcaffc2f9bad0d7dc8b3dba904c73319384d8c34e44dfe7be82e463fd6d0f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'schedule',
        columns: [
          col('batchId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('dayOfWeek', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('endTime', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('location', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('meetingUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('mode', 'text', {
            notNull: true,
            default: lit('OFFLINE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('startTime', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'schedule',
        constraint: 'schedule_batchId_dayOfWeek_startTime_key',
        columns: ['batchId', 'dayOfWeek', 'startTime'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'schedule',
        index: 'schedule_batchId_idx_84d4b0b9',
        columns: ['batchId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'schedule',
        foreignKey: {
          name: 'schedule_batchId_fkey',
          columns: ['batchId'],
          references: { schema: 'public', table: 'batch', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
