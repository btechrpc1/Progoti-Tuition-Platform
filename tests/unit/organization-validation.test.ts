import test from "node:test";
import assert from "node:assert/strict";

import {
  ORGANIZATION_TYPES,
  isOrganizationType,
  isValidOrganizationEmail,
  isValidOrganizationWebsite,
  makeOrganizationSlug,
  optionalText,
} from "../../src/lib/validation/organization.ts";

test("accepts all supported organization types", () => {
  for (const type of ORGANIZATION_TYPES) {
    assert.equal(isOrganizationType(type), true);
  }
});

test("rejects unsupported organization types", () => {
  assert.equal(isOrganizationType("UNIVERSITY"), false);
  assert.equal(isOrganizationType(null), false);
  assert.equal(isOrganizationType(123), false);
});

test("trims optional text and handles empty values", () => {
  assert.equal(optionalText({ city: " Malda " }, "city", 120), "Malda");
  assert.equal(optionalText({}, "city", 120), null);
  assert.equal(optionalText({ city: " " }, "city", 120), null);
  assert.equal(optionalText({ city: null }, "city", 120), null);
});

test("rejects invalid optional text values", () => {
  assert.equal(optionalText({ city: 123 }, "city", 120), undefined);
  assert.equal(optionalText({ city: "Malda" }, "city", 3), undefined);
});

test("validates organization email addresses", () => {
  assert.equal(isValidOrganizationEmail("office@example.com"), true);
  assert.equal(isValidOrganizationEmail("invalid-email"), false);
  assert.equal(isValidOrganizationEmail("office@"), false);
});

test("accepts only valid HTTP and HTTPS website URLs", () => {
  assert.equal(isValidOrganizationWebsite("https://example.com"), true);
  assert.equal(isValidOrganizationWebsite("http://example.com"), true);
  assert.equal(isValidOrganizationWebsite("http://"), false);
  assert.equal(isValidOrganizationWebsite("javascript:alert(1)"), false);
  assert.equal(isValidOrganizationWebsite("not-a-url"), false);
});

test("generates normalized unique organization slugs", () => {
  const first = makeOrganizationSlug("Malda Coaching Center");
  const second = makeOrganizationSlug("Malda Coaching Center");

  assert.match(first, /^malda-coaching-center-[0-9a-f-]{8}$/);
  assert.notEqual(first, second);
});

test("generates a fallback slug for names without ASCII characters", () => {
  assert.match(makeOrganizationSlug("বাংলা শিক্ষা"), /^organization-[0-9a-f-]{8}$/);
});
