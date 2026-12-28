export function canManageOrganization(role: unknown): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canManageOrganizationBranches(role: unknown): boolean {
  return canManageOrganization(role);
}
