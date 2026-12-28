#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/c69580a2b5bf24ad130620c48d1d2b1893148d463564b68efa9af567a6acd461/contract';
import startContract from '../../snapshots/c69580a2b5bf24ad130620c48d1d2b1893148d463564b68efa9af567a6acd461/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f8adcf5776b6fa1f0fb5bfdc309fc33b3b5cae4b6d4410464e11b028252a8ff2/contract';
import endContract from '../../snapshots/f8adcf5776b6fa1f0fb5bfdc309fc33b3b5cae4b6d4410464e11b028252a8ff2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'feePaymentAudit',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('actorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('newStatus', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paymentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('paymentMethod', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('previousStatus', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'feePaymentAudit',
        index: 'feePaymentAudit_actorId_idx_a58f6b4b',
        columns: ['actorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'feePaymentAudit',
        index: 'feePaymentAudit_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'feePaymentAudit',
        index: 'feePaymentAudit_paymentId_idx_b2fe9a10',
        columns: ['paymentId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feePaymentAudit',
        foreignKey: {
          name: 'feePaymentAudit_paymentId_fkey',
          columns: ['paymentId'],
          references: { schema: 'public', table: 'feePayment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feePaymentAudit',
        foreignKey: {
          name: 'feePaymentAudit_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
