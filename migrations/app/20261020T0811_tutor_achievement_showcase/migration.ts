#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4bd8957e963cb232278cefaaa0565f3fe60f9b7062aeea260c2eafb88be5175a/contract';
import endContract from '../../snapshots/4bd8957e963cb232278cefaaa0565f3fe60f9b7062aeea260c2eafb88be5175a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/abd60b5a901b0e2bcf8ed8ffc82992e4413dc5b22932931b6cf04803e91e753b/contract';
import startContract from '../../snapshots/abd60b5a901b0e2bcf8ed8ffc82992e4413dc5b22932931b6cf04803e91e753b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'tutorAchievement',
        columns: [
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('evidenceRef', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('examName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('institution', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('isPublic', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('result', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('studentConsentGranted', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('studentConsentRecordedAt', 'timestamptz', {
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('studentDisplayName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tutorProfileId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('verificationStatus', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('year', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'tutorAchievement_category_check_9ec68418',
            "\"category\" IN ('QUALIFICATION_AWARD', 'COMPETITIVE_EXAM', 'STUDENT_SUCCESS')",
          ),
          checkExpression(
            'tutorAchievement_verificationStatus_check_1196a235',
            "\"verificationStatus\" IN ('PENDING', 'VERIFIED', 'UNVERIFIED')",
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievement',
        index: 'tutorAchievement_category_idx_f2600f8e',
        columns: ['category'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievement',
        index: 'tutorAchievement_isPublic_idx_ceb5dcf6',
        columns: ['isPublic'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievement',
        index: 'tutorAchievement_tutorProfileId_idx_c9a9af10',
        columns: ['tutorProfileId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tutorAchievement',
        index: 'tutorAchievement_verificationStatus_idx_d9c050e0',
        columns: ['verificationStatus'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tutorAchievement',
        foreignKey: {
          name: 'tutorAchievement_tutorProfileId_fkey',
          columns: ['tutorProfileId'],
          references: { schema: 'public', table: 'tutorProfile', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
