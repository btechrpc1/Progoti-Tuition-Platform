import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "backups/**", // Archived historical backups
    ".agents/**",
    ".claude/**",
    ".cursor/**",
    ".devin/**",
    ".organization-backups/**",
    ".organization-contract-validation/**",
    ".refund-contract-rc11-test.d.ts",

    // Prisma-generated contracts and immutable migration snapshots.
    "prisma/contract.d.ts",
    "prisma/generated/**",
    "prisma/contract-artifacts-backup-*/**",
    "migrations/snapshots/**",

    // Historical source backups; lint the active source files instead.
    "**/*.bak",
    "**/*.backup*",
    "**/*.pre-*",
  ]),
]);

export default eslintConfig;
