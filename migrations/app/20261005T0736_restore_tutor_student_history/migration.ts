#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/48b8293e3955a032926464454fe2b0b2048df1331070e0633abfe64ab1dbd2d2/contract';
import startContract from '../../snapshots/48b8293e3955a032926464454fe2b0b2048df1331070e0633abfe64ab1dbd2d2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/9bfa472ff8461264fd066c4065e4c51dcf30d83c40f0ace6d129584ee01828c9/contract';
import endContract from '../../snapshots/9bfa472ff8461264fd066c4065e4c51dcf30d83c40f0ace6d129584ee01828c9/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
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
        table: 'tutorStudent',
        columns: [
          col('id', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('joinedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('studentId', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('tutorId', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tutorStudent',
        constraint: 'tutorStudent_tutorId_studentId_key',
        columns: ['tutorId', 'studentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudent',
        index: 'tutorStudent_studentId_idx_bf255322',
        columns: ['studentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudent',
        index: 'tutorStudent_tutorId_idx_b1180547',
        columns: ['tutorId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorStudent',
        foreignKey: {
          name: 'tutorStudent_tutorId_fkey',
          columns: ['tutorId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorStudent',
        foreignKey: {
          name: 'tutorStudent_studentId_fkey',
          columns: ['studentId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
