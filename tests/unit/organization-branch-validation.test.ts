import test from "node:test";
import assert from "node:assert/strict";

import {
  ORGANIZATION_BRANCH_TEXT_LIMITS,
  validateOrganizationBranch,
  validateOrganizationBranchUpdate,
} from "../../src/lib/validation/organization-branch.ts";

const validBranch = {
  name: "Malda Main Branch",
  address: "Station Road",
  city: "Malda",
  district: "Malda",
  state: "West Bengal",
  postalCode: "732101",
  phone: "9876543210",
  email: "malda@example.com",
};

test("accepts a valid branch and applies safe defaults", () => {
  const result = validateOrganizationBranch(validBranch);

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.name, "Malda Main Branch");
    assert.equal(result.data.city, "Malda");
    assert.equal(result.data.isHeadquarters, false);
    assert.equal(result.data.isActive, true);
  }
});

test("trims branch name and optional text fields", () => {
  const result = validateOrganizationBranch({
    ...validBranch,
    name: " Malda Branch ",
    city: " Malda ",
    email: " office@example.com ",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.name, "Malda Branch");
    assert.equal(result.data.city, "Malda");
    assert.equal(result.data.email, "office@example.com");
  }
});

test("rejects non-object request bodies", () => {
  assert.equal(validateOrganizationBranch(null).success, false);
  assert.equal(validateOrganizationBranch([]).success, false);
  assert.equal(validateOrganizationBranch("branch").success, false);
});

test("requires a valid branch name", () => {
  assert.equal(validateOrganizationBranch({ ...validBranch, name: "" }).success, false);
  assert.equal(validateOrganizationBranch({ ...validBranch, name: "A" }).success, false);
  assert.equal(validateOrganizationBranch({ ...validBranch, name: 123 }).success, false);
  assert.equal(
    validateOrganizationBranch({
      ...validBranch,
      name: "A".repeat(ORGANIZATION_BRANCH_TEXT_LIMITS.name + 1),
    }).success,
    false,
  );
});

test("rejects unsupported fields", () => {
  const result = validateOrganizationBranch({
    ...validBranch,
    organizationId: "another-organization",
  });

  assert.equal(result.success, false);
});

test("validates optional text types and maximum lengths", () => {
  assert.equal(
    validateOrganizationBranch({ ...validBranch, city: 123 }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranch({
      ...validBranch,
      address: "A".repeat(ORGANIZATION_BRANCH_TEXT_LIMITS.address + 1),
    }).success,
    false,
  );
});

test("accepts empty optional values as null", () => {
  const result = validateOrganizationBranch({
    ...validBranch,
    address: "",
    city: null,
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.address, null);
    assert.equal(result.data.city, null);
  }
});

test("rejects invalid email addresses", () => {
  assert.equal(
    validateOrganizationBranch({ ...validBranch, email: "invalid-email" }).success,
    false,
  );
});

test("validates headquarters and active flags as booleans", () => {
  assert.equal(
    validateOrganizationBranch({
      ...validBranch,
      isHeadquarters: true,
      isActive: false,
    }).success,
    true,
  );

  assert.equal(
    validateOrganizationBranch({
      ...validBranch,
      isHeadquarters: "yes",
    }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranch({
      ...validBranch,
      isActive: "yes",
    }).success,
    false,
  );
});

test("accepts partial branch updates without adding defaults", () => {
  const result = validateOrganizationBranchUpdate({
    city: " Siliguri ",
    isActive: false,
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.deepEqual(result.data, {
      city: "Siliguri",
      isActive: false,
    });
  }
});

test("accepts a name-only branch update", () => {
  const result = validateOrganizationBranchUpdate({
    name: " Updated Branch ",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.deepEqual(result.data, { name: "Updated Branch" });
  }
});

test("rejects empty and non-object update bodies", () => {
  assert.equal(validateOrganizationBranchUpdate({}).success, false);
  assert.equal(validateOrganizationBranchUpdate(null).success, false);
  assert.equal(validateOrganizationBranchUpdate([]).success, false);
  assert.equal(validateOrganizationBranchUpdate("branch").success, false);
});

test("rejects unsupported update fields", () => {
  assert.equal(
    validateOrganizationBranchUpdate({
      organizationId: "another-organization",
    }).success,
    false,
  );
});

test("validates updated branch names", () => {
  assert.equal(
    validateOrganizationBranchUpdate({ name: "A" }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranchUpdate({
      name: "A".repeat(ORGANIZATION_BRANCH_TEXT_LIMITS.name + 1),
    }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranchUpdate({ name: 123 }).success,
    false,
  );
});

test("accepts null and empty optional update values as null", () => {
  const result = validateOrganizationBranchUpdate({
    address: "",
    city: null,
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.deepEqual(result.data, {
      address: null,
      city: null,
    });
  }
});

test("validates updated email and optional text fields", () => {
  assert.equal(
    validateOrganizationBranchUpdate({ email: "invalid-email" }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranchUpdate({ phone: 123 }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranchUpdate({
      address: "A".repeat(ORGANIZATION_BRANCH_TEXT_LIMITS.address + 1),
    }).success,
    false,
  );
});

test("validates headquarters and active update flags", () => {
  assert.equal(
    validateOrganizationBranchUpdate({
      isHeadquarters: true,
      isActive: false,
    }).success,
    true,
  );

  assert.equal(
    validateOrganizationBranchUpdate({ isHeadquarters: "yes" }).success,
    false,
  );

  assert.equal(
    validateOrganizationBranchUpdate({ isActive: "yes" }).success,
    false,
  );
});
