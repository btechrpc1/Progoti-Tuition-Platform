export const ORGANIZATION_BRANCH_TEXT_LIMITS = {
  name: 120,
  address: 500,
  city: 120,
  district: 120,
  state: 120,
  postalCode: 20,
  phone: 30,
  email: 254,
} as const;

export type OrganizationBranchInput = {
  name: string;
  address: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  isHeadquarters: boolean;
  isActive: boolean;
};

export type OrganizationBranchValidationResult =
  | { success: true; data: OrganizationBranchInput }
  | { success: false; error: string };

export function validateOrganizationBranch(
  input: unknown,
): OrganizationBranchValidationResult {
  if (
    input === null ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    return { success: false, error: "Request body must be a JSON object." };
  }

  const body = input as Record<string, unknown>;

  const allowedFields = new Set([
    "name",
    "address",
    "city",
    "district",
    "state",
    "postalCode",
    "phone",
    "email",
    "isHeadquarters",
    "isActive",
  ]);

  const unsupportedField = Object.keys(body).find(
    (key) => !allowedFields.has(key),
  );

  if (unsupportedField) {
    return {
      success: false,
      error: `Unsupported field: ${unsupportedField}.`,
    };
  }

  if (typeof body.name !== "string") {
    return { success: false, error: "Branch name is required." };
  }

  const name = body.name.trim();

  if (name.length < 2 || name.length > ORGANIZATION_BRANCH_TEXT_LIMITS.name) {
    return {
      success: false,
      error: "Branch name must be between 2 and 120 characters.",
    };
  }

  const optionalFields = [
    "address",
    "city",
    "district",
    "state",
    "postalCode",
    "phone",
    "email",
  ] as const;

  const values: Record<string, string | null> = {};

  for (const key of optionalFields) {
    const value = body[key];

    if (value === undefined || value === null || value === "") {
      values[key] = null;
      continue;
    }

    if (typeof value !== "string") {
      return {
        success: false,
        error: `${key} must be a string or null.`,
      };
    }

    const trimmed = value.trim();

    if (trimmed.length > ORGANIZATION_BRANCH_TEXT_LIMITS[key]) {
      return {
        success: false,
        error: `${key} exceeds its maximum allowed length.`,
      };
    }

    values[key] = trimmed || null;
  }

  if (
    values.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
  ) {
    return { success: false, error: "Invalid branch email address." };
  }

  if (
    body.isHeadquarters !== undefined &&
    typeof body.isHeadquarters !== "boolean"
  ) {
    return {
      success: false,
      error: "isHeadquarters must be a boolean.",
    };
  }

  if (
    body.isActive !== undefined &&
    typeof body.isActive !== "boolean"
  ) {
    return { success: false, error: "isActive must be a boolean." };
  }

  return {
    success: true,
    data: {
      name,
      address: values.address,
      city: values.city,
      district: values.district,
      state: values.state,
      postalCode: values.postalCode,
      phone: values.phone,
      email: values.email,
      isHeadquarters: body.isHeadquarters === true,
      isActive: body.isActive !== false,
    },
  };
}

export type OrganizationBranchUpdateInput =
  Partial<OrganizationBranchInput>;

export type OrganizationBranchUpdateValidationResult =
  | { success: true; data: OrganizationBranchUpdateInput }
  | { success: false; error: string };

export function validateOrganizationBranchUpdate(
  input: unknown,
): OrganizationBranchUpdateValidationResult {
  if (
    input === null ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    return { success: false, error: "Request body must be a JSON object." };
  }

  const body = input as Record<string, unknown>;
  const allowedFields = new Set([
    "name",
    "address",
    "city",
    "district",
    "state",
    "postalCode",
    "phone",
    "email",
    "isHeadquarters",
    "isActive",
  ]);

  const keys = Object.keys(body);

  if (keys.length === 0) {
    return { success: false, error: "At least one field is required." };
  }

  const unsupportedField = keys.find((key) => !allowedFields.has(key));

  if (unsupportedField) {
    return {
      success: false,
      error: `Unsupported field: ${unsupportedField}.`,
    };
  }

  const data: OrganizationBranchUpdateInput = {};

  if (Object.hasOwn(body, "name")) {
    if (typeof body.name !== "string") {
      return { success: false, error: "Branch name must be a string." };
    }

    const name = body.name.trim();

    if (
      name.length < 2 ||
      name.length > ORGANIZATION_BRANCH_TEXT_LIMITS.name
    ) {
      return {
        success: false,
        error: "Branch name must be between 2 and 120 characters.",
      };
    }

    data.name = name;
  }

  const optionalFields = [
    "address",
    "city",
    "district",
    "state",
    "postalCode",
    "phone",
    "email",
  ] as const;

  for (const key of optionalFields) {
    if (!Object.hasOwn(body, key)) continue;

    const value = body[key];

    if (value === null || value === "") {
      data[key] = null;
      continue;
    }

    if (typeof value !== "string") {
      return {
        success: false,
        error: `${key} must be a string or null.`,
      };
    }

    const trimmed = value.trim();

    if (trimmed.length > ORGANIZATION_BRANCH_TEXT_LIMITS[key]) {
      return {
        success: false,
        error: `${key} exceeds its maximum allowed length.`,
      };
    }

    data[key] = trimmed || null;
  }

  if (
    data.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
  ) {
    return { success: false, error: "Invalid branch email address." };
  }

  for (const key of ["isHeadquarters", "isActive"] as const) {
    if (!Object.hasOwn(body, key)) continue;

    if (typeof body[key] !== "boolean") {
      return {
        success: false,
        error: `${key} must be a boolean.`,
      };
    }

    data[key] = body[key];
  }

  return { success: true, data };
}
