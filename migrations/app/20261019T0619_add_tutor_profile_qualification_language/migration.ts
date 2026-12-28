#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/abd60b5a901b0e2bcf8ed8ffc82992e4413dc5b22932931b6cf04803e91e753b/contract';
import endContract from '../../snapshots/abd60b5a901b0e2bcf8ed8ffc82992e4413dc5b22932931b6cf04803e91e753b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d3390f378ac64511a37277eccc5690a2eb8b568aa9538f746d86fe3bc8c4acf5/contract';
import startContract from '../../snapshots/d3390f378ac64511a37277eccc5690a2eb8b568aa9538f746d86fe3bc8c4acf5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'tutorProfile',
        column: col('qualification', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'tutorProfile',
        column: col('teachingLanguage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
