export const ORGANIZATION_TYPES = [
  "COACHING_INSTITUTE",
  "SCHOOL",
  "COLLEGE",
] as const;

export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

export function isOrganizationType(
  value: unknown
): value is OrganizationType {
  return (
    typeof value === "string" &&
    ORGANIZATION_TYPES.includes(value as OrganizationType)
  );
}

export function optionalText(
  body: Record<string, unknown>,
  key: string,
  maxLength: number
): string | null | undefined {
  if (!(key in body)) return null;
  if (body[key] === null || body[key] === "") return null;
  if (typeof body[key] !== "string") return undefined;

  const value = body[key].trim();

  if (!value) return null;
  if (value.length > maxLength) return undefined;

  return value;
}

export function isValidOrganizationEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidOrganizationWebsite(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

export function makeOrganizationSlug(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);

  return `${base || "organization"}-${crypto.randomUUID().slice(0, 8)}`;
}
