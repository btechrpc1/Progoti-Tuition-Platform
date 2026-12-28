#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/25f4e21a2998316000b40dd2ff77a4c69cacdf18c41175cc816b70d83c5edfd7/contract';
import startContract from '../../snapshots/25f4e21a2998316000b40dd2ff77a4c69cacdf18c41175cc816b70d83c5edfd7/contract.json' with { type: 'json' };

import type { Contract as End } from '../../snapshots/efcec1c19724c62ffc0d53c3b1108f32450531db997b214a1e05478cb3e22f5b/contract';
import endContract from '../../snapshots/efcec1c19724c62ffc0d53c3b1108f32450531db997b214a1e05478cb3e22f5b/contract.json' with { type: 'json' };

import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'user',
        constraint: 'user_status_check_1527ac15',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'user',
        constraint: 'user_status_check_3a7c0f48',
        expression: "\"status\" IN ('ACTIVE', 'SUSPENDED', 'DELETED')",
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
