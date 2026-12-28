#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/34216302505db9f6360419831e9c74c5d8b720cd3d437ab1dca84a66e5d691ba/contract';
import endContract from '../../snapshots/34216302505db9f6360419831e9c74c5d8b720cd3d437ab1dca84a66e5d691ba/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/65765a9a532ea3521db309f438dd942ad6f481f23cde181c8bda39f02d0f43e4/contract';
import startContract from '../../snapshots/65765a9a532ea3521db309f438dd942ad6f481f23cde181c8bda39f02d0f43e4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'attendance',
        columns: [
          col('attendanceDate', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('batchId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PRESENT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('studentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
        table: 'attendance',
        constraint: 'attendance_batchId_studentId_attendanceDate_key',
        columns: ['batchId', 'studentId', 'attendanceDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'attendance',
        index: 'attendance_batchId_idx_84d4b0b9',
        columns: ['batchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'attendance',
        index: 'attendance_studentId_idx_bf255322',
        columns: ['studentId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'attendance',
        foreignKey: {
          name: 'attendance_batchId_fkey',
          columns: ['batchId'],
          references: { schema: 'public', table: 'batch', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'attendance',
        foreignKey: {
          name: 'attendance_studentId_fkey',
          columns: ['studentId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
