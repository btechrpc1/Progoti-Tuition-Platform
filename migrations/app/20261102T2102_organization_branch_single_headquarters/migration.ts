#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/34ba2b5bb97f5cfaf394fad47d851113d3be15a220f76884cfece4756040ed75/contract';
import startContract from '../../snapshots/34ba2b5bb97f5cfaf394fad47d851113d3be15a220f76884cfece4756040ed75/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/93c00170470db68549f9c01a62b786808d8f7d3bc198799de4c16c8d66ba75d4/contract';
import endContract from '../../snapshots/93c00170470db68549f9c01a62b786808d8f7d3bc198799de4c16c8d66ba75d4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({
        schema: 'public',
        table: 'organizationBranch',
        index: 'organizationBranch_organizationId_idx_2e17ef41',
      }),
      this.createIndex({
        schema: 'public',
        table: 'organizationBranch',
        index: 'organizationBranch_one_headquarters_per_org_key_b38480c8',
        columns: ['organizationId'],
        extras: { where: '"isHeadquarters" = true', unique: true },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
