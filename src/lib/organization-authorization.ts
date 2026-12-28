import "server-only";

import { getCurrentAdmin } from "@/lib/admin-auth";
import { getCurrentUser } from "@/lib/auth";

export async function getOrganizationActor() {
  const admin = await getCurrentAdmin();

  if (admin) {
    return {
      kind: "platform-admin" as const,
      id: admin.id,
      role: "ADMIN" as const,
    };
  }

  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return {
    kind: "organization-user" as const,
    id: user.id,
    role: user.role,
  };
}
