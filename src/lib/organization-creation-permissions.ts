export function canCreateOrganization(role: unknown): boolean {
  return role === "TUTOR" || role === "ADMIN";
}
