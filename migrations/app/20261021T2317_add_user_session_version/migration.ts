#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0439a11da497b65dbb2003f1a3ccdd7824c73dd66c80ff8f7a35fc0944b68a5b/contract';
import startContract from '../../snapshots/0439a11da497b65dbb2003f1a3ccdd7824c73dd66c80ff8f7a35fc0944b68a5b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bddcbcd9208f0729a678e3527c55a898da53c5c337dbe64412b2eb0e464071df/contract';
import endContract from '../../snapshots/bddcbcd9208f0729a678e3527c55a898da53c5c337dbe64412b2eb0e464071df/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('sessionVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
