#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0f632f911726d3b8c45ecdd09355c305ed912dbabf69ea0c4bbc66f0e519505b/contract';
import endContract from '../../snapshots/0f632f911726d3b8c45ecdd09355c305ed912dbabf69ea0c4bbc66f0e519505b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/93c00170470db68549f9c01a62b786808d8f7d3bc198799de4c16c8d66ba75d4/contract';
import startContract from '../../snapshots/93c00170470db68549f9c01a62b786808d8f7d3bc198799de4c16c8d66ba75d4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'tutorAchievement',
        column: col('archivedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-temporal@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
