#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/85a114c2adc6974f7963760ccfc33d78664e79fadfe3c395dab46373a7b15ce9/contract';
import endContract from '../../snapshots/85a114c2adc6974f7963760ccfc33d78664e79fadfe3c395dab46373a7b15ce9/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/bddcbcd9208f0729a678e3527c55a898da53c5c337dbe64412b2eb0e464071df/contract';
import startContract from '../../snapshots/bddcbcd9208f0729a678e3527c55a898da53c5c337dbe64412b2eb0e464071df/contract.json' with { type: 'json' };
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
        table: 'tutorStudentRequest',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('recipientId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('senderId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
            'tutorStudentRequest_status_check_b5878d47',
            "\"status\" IN ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED')",
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudentRequest',
        index: 'tutorStudentRequest_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudentRequest',
        index: 'tutorStudentRequest_recipientId_idx_c9527cf8',
        columns: ['recipientId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudentRequest',
        index: 'tutorStudentRequest_recipientId_status_idx_06c03403',
        columns: ['recipientId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudentRequest',
        index: 'tutorStudentRequest_senderId_idx_4689c490',
        columns: ['senderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorStudentRequest',
        index: 'tutorStudentRequest_senderId_status_idx_4d7d6199',
        columns: ['senderId', 'status'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorStudentRequest',
        foreignKey: {
          name: 'tutorStudentRequest_senderId_fkey',
          columns: ['senderId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorStudentRequest',
        foreignKey: {
          name: 'tutorStudentRequest_recipientId_fkey',
          columns: ['recipientId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
