#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7af2919d7f8da633c69cf0ae966a2d4492e33fd18ad245b6661b3e15cfbc2852/contract';
import startContract from '../../snapshots/7af2919d7f8da633c69cf0ae966a2d4492e33fd18ad245b6661b3e15cfbc2852/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e245690d514bf62600e8b59152de64973aed333b0cc38400cb10d850ab2d35e1/contract';
import endContract from '../../snapshots/e245690d514bf62600e8b59152de64973aed333b0cc38400cb10d850ab2d35e1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'assignmentAttempt',
        column: col('feedback', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
