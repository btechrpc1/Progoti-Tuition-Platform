#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/d3390f378ac64511a37277eccc5690a2eb8b568aa9538f746d86fe3bc8c4acf5/contract';
import endContract from '../../snapshots/d3390f378ac64511a37277eccc5690a2eb8b568aa9538f746d86fe3bc8c4acf5/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f8adcf5776b6fa1f0fb5bfdc309fc33b3b5cae4b6d4410464e11b028252a8ff2/contract';
import startContract from '../../snapshots/f8adcf5776b6fa1f0fb5bfdc309fc33b3b5cae4b6d4410464e11b028252a8ff2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'directMessage',
        columns: [
          col('body', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('readAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-temporal@1' } }),
          col('recipientId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('senderId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'directMessage',
        index: 'directMessage_recipientId_idx_c9527cf8',
        columns: ['recipientId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'directMessage',
        index: 'directMessage_recipientId_readAt_idx_51a86344',
        columns: ['recipientId', 'readAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'directMessage',
        index: 'directMessage_senderId_idx_4689c490',
        columns: ['senderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'directMessage',
        index: 'directMessage_senderId_recipientId_createdAt_idx_6cf1f7d2',
        columns: ['senderId', 'recipientId', 'createdAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'directMessage',
        foreignKey: {
          name: 'directMessage_senderId_fkey',
          columns: ['senderId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'directMessage',
        foreignKey: {
          name: 'directMessage_recipientId_fkey',
          columns: ['recipientId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
