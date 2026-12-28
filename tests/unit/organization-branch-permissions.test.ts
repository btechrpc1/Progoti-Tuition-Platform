import test from "node:test";
import assert from "node:assert/strict";

import {
  canManageOrganization,
  canManageOrganizationBranches,
} from "../../src/lib/organization-branch-permissions.ts";

const roleCases = [
  ["OWNER", true],
  ["ADMIN", true],
  ["MANAGER", false],
  ["TEACHER", false],
  ["STAFF", false],
  ["UNKNOWN", false],
  ["", false],
  [null, false],
  [undefined, false],
] as const;

test("only OWNER and ADMIN can manage organizations and branches", () => {
  for (const [role, expected] of roleCases) {
    assert.equal(
      canManageOrganization(role),
      expected,
      `Organization permission for role: ${role}`,
    );

    assert.equal(
      canManageOrganizationBranches(role),
      expected,
      `Branch permission for role: ${role}`,
    );
  }
});
