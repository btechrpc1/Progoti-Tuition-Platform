export type OrganizationBranchConflict =
  | "HEADQUARTERS_CONFLICT"
  | "BRANCH_NAME_CONFLICT"
  | "UNIQUE_CONFLICT";

const HEADQUARTERS_CONSTRAINT =
  "organizationBranch_one_headquarters_per_org_key_b38480c8";

const BRANCH_NAME_CONSTRAINT =
  "organizationBranch_organizationId_name_key";

function getErrorCode(error: unknown): string | undefined {
  if (error === null || typeof error !== "object") return undefined;

  if ("code" in error && typeof error.code === "string") {
    return error.code;
  }

  if ("sqlState" in error && error.sqlState === "23505") {
    return "P2002";
  }

  if ("cause" in error) {
    return getErrorCode(error.cause);
  }

  return undefined;
}

function getSqlConstraint(error: unknown): string | undefined {
  if (error === null || typeof error !== "object") return undefined;

  if ("constraint" in error && typeof error.constraint === "string") {
    return error.constraint;
  }

  if ("cause" in error) {
    return getSqlConstraint(error.cause);
  }

  return undefined;
}

export function classifyOrganizationBranchConflict(
  error: unknown,
): OrganizationBranchConflict | undefined {
  if (getErrorCode(error) !== "P2002") return undefined;

  const constraint = getSqlConstraint(error);

  if (constraint === HEADQUARTERS_CONSTRAINT) {
    return "HEADQUARTERS_CONFLICT";
  }

  if (constraint === BRANCH_NAME_CONSTRAINT) {
    return "BRANCH_NAME_CONFLICT";
  }

  return "UNIQUE_CONFLICT";
}
