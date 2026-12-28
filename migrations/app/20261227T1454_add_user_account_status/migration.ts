#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/25f4e21a2998316000b40dd2ff77a4c69cacdf18c41175cc816b70d83c5edfd7/contract';
import endContract from '../../snapshots/25f4e21a2998316000b40dd2ff77a4c69cacdf18c41175cc816b70d83c5edfd7/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e245690d514bf62600e8b59152de64973aed333b0cc38400cb10d850ab2d35e1/contract';
import startContract from '../../snapshots/e245690d514bf62600e8b59152de64973aed333b0cc38400cb10d850ab2d35e1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('status', 'text', {
          notNull: true,
          default: lit('ACTIVE'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'user',
        constraint: 'user_status_check_1527ac15',
        expression: "\"status\" IN ('ACTIVE', 'SUSPENDED')",
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
