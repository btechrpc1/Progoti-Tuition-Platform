import "server-only";
import { cookies } from "next/headers";
import { createDb } from "@/lib/db";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/lib/admin-session";

export async function getCurrentAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (!token) return null;

  const session = verifyAdminSessionToken(token);
  if (!session) return null;

  const db = createDb();

  try {
    await db.connect();

    const user = await db.orm.public.User
      .where({ id: session.userId })
      .first();

    if (!user) return null;

    const record = user as {
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
      sessionVersion: number;
    };

    if (
      record.role !== "ADMIN" ||
      record.status !== "ACTIVE" ||
      record.sessionVersion !== session.sessionVersion
    ) {
      return null;
    }

    return {
      id: record.id,
      name: record.name,
      email: record.email,
      role: "ADMIN" as const,
    };
  } catch (error) {
    console.error("GET CURRENT ADMIN FAILED:", error);
    return null;
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN DB CLOSE FAILED:", error);
    });
  }
}
