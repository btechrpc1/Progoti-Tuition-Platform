#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/206d77c74b33a10dda4baa446bcecda6fb6863c92ff191903f90dfbe1008c7cc/contract';
import startContract from '../../snapshots/206d77c74b33a10dda4baa446bcecda6fb6863c92ff191903f90dfbe1008c7cc/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c69580a2b5bf24ad130620c48d1d2b1893148d463564b68efa9af567a6acd461/contract';
import endContract from '../../snapshots/c69580a2b5bf24ad130620c48d1d2b1893148d463564b68efa9af567a6acd461/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.setDefault({
        schema: 'public',
        table: 'feePayment',
        column: 'status',
        defaultSql: "DEFAULT 'PENDING'",
        operationClass: 'widening',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
