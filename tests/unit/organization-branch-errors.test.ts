import test from "node:test";
import assert from "node:assert/strict";

import {
  classifyOrganizationBranchConflict,
} from "../../src/lib/organization-branch-errors.ts";

const HQ_CONSTRAINT =
  "organizationBranch_one_headquarters_per_org_key_b38480c8";

const BRANCH_NAME_CONSTRAINT =
  "organizationBranch_organizationId_name_key";

test("classifies the headquarters partial unique constraint", () => {
  const error = {
    sqlState: "23505",
    constraint: HQ_CONSTRAINT,
  };

  assert.equal(
    classifyOrganizationBranchConflict(error),
    "HEADQUARTERS_CONFLICT",
  );
});

test("classifies duplicate organization branch names", () => {
  const error = {
    code: "P2002",
    meta: { target: ["organizationId", "name"] },
    cause: {
      sqlState: "23505",
      constraint: BRANCH_NAME_CONSTRAINT,
    },
  };

  assert.equal(
    classifyOrganizationBranchConflict(error),
    "BRANCH_NAME_CONFLICT",
  );
});

test("classifies an unknown unique constraint separately", () => {
  const error = {
    sqlState: "23505",
    constraint: "organizationBranch_some_other_unique_key",
  };

  assert.equal(
    classifyOrganizationBranchConflict(error),
    "UNIQUE_CONFLICT",
  );
});

test("finds PostgreSQL constraint metadata through nested causes", () => {
  const error = {
    code: "P2002",
    cause: {
      cause: {
        sqlState: "23505",
        constraint: HQ_CONSTRAINT,
      },
    },
  };

  assert.equal(
    classifyOrganizationBranchConflict(error),
    "HEADQUARTERS_CONFLICT",
  );
});

test("does not classify non-unique database errors as conflicts", () => {
  assert.equal(
    classifyOrganizationBranchConflict({
      sqlState: "23503",
      constraint: "some_foreign_key",
    }),
    undefined,
  );

  assert.equal(classifyOrganizationBranchConflict(new Error("Database unavailable")), undefined);
});
