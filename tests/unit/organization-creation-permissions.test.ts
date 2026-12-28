import test from "node:test";
import assert from "node:assert/strict";

import {
  canCreateOrganization,
} from "../../src/lib/organization-creation-permissions.ts";

test("only TUTOR and platform ADMIN can create organizations", () => {
  const cases = [
    ["TUTOR", true],
    ["ADMIN", true],
    ["STUDENT", false],
    ["PARENT", false],
    ["OWNER", false],
    ["MANAGER", false],
    ["UNKNOWN", false],
    ["", false],
    [null, false],
    [undefined, false],
  ] as const;

  for (const [role, expected] of cases) {
    assert.equal(
      canCreateOrganization(role),
      expected,
      `Organization creation permission for role: ${role}`,
    );
  }
});
