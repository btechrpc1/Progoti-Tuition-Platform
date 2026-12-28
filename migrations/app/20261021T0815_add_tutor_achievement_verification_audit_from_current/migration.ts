#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0439a11da497b65dbb2003f1a3ccdd7824c73dd66c80ff8f7a35fc0944b68a5b/contract';
import endContract from '../../snapshots/0439a11da497b65dbb2003f1a3ccdd7824c73dd66c80ff8f7a35fc0944b68a5b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4bd8957e963cb232278cefaaa0565f3fe60f9b7062aeea260c2eafb88be5175a/contract';
import startContract from '../../snapshots/4bd8957e963cb232278cefaaa0565f3fe60f9b7062aeea260c2eafb88be5175a/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'tutorAchievementVerificationAudit',
        columns: [
          col('achievementId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('newStatus', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('previousStatus', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reviewerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'tutorAchievementVerificationAudit_newStatus_check_91d734d6',
            "\"newStatus\" IN ('PENDING', 'VERIFIED', 'UNVERIFIED')",
          ),
          checkExpression(
            'tutorAchievementVerificationAudit_previousStatus_check_671c54d8',
            "\"previousStatus\" IN ('PENDING', 'VERIFIED', 'UNVERIFIED')",
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievementVerificationAudit',
        index: 'tav_audit_achievement_created_idx',
        columns: ['achievementId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievementVerificationAudit',
        index: 'tutorAchievementVerificationAudit_achievementId_idx_05a27a05',
        columns: ['achievementId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievementVerificationAudit',
        index: 'tutorAchievementVerificationAudit_reviewerId_idx_25a27b4e',
        columns: ['reviewerId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorAchievementVerificationAudit',
        foreignKey: {
          name: 'tutorAchievementVerificationAudit_achievementId_fkey',
          columns: ['achievementId'],
          references: { schema: 'public', table: 'tutorAchievement', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorAchievementVerificationAudit',
        foreignKey: {
          name: 'tutorAchievementVerificationAudit_reviewerId_fkey',
          columns: ['reviewerId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
