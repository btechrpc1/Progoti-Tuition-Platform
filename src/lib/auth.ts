import { cookies } from "next/headers";
import { createDb } from "@/lib/db";
import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/session";

const ALLOWED_ROLES = ["TUTOR", "STUDENT", "PARENT"] as const;

type AuthRole = (typeof ALLOWED_ROLES)[number];

function isAuthRole(value: unknown): value is AuthRole {
  return (
    typeof value === "string" &&
    ALLOWED_ROLES.includes(value as AuthRole)
  );
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const session = verifySessionToken(token);

  if (!session || !isAuthRole(session.role)) {
    return null;
  }

  const db = createDb();

  try {
    await db.connect();

    const user = await db.orm.public.User
      .where({ id: session.userId })
      .first();

    if (!user) {
      return null;
    }

    const userRecord = user as {
      id: string;
      name: string;
      email: string;
      phone: string | null;
      role: string;
      status: string;
      sessionVersion: number;
    };

    if (
      !isAuthRole(userRecord.role) ||
      userRecord.role !== session.role ||
      userRecord.status !== "ACTIVE" ||
      userRecord.sessionVersion !== session.sessionVersion
    ) {
      return null;
    }

    return {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      phone: userRecord.phone,
      role: userRecord.role,
    };
  } catch (error) {
    const err = error as {
      name?: unknown;
      message?: unknown;
      why?: unknown;
      cause?: unknown;
      meta?: unknown;
    };

    const cause = err?.cause;
    console.error("GET CURRENT USER FAILED DETAILS:", {
      name: err?.name,
      message: err?.message,
      why: err?.why,
      causeMessage:
        cause instanceof Error ? cause.message : undefined,
      causeName:
        cause instanceof Error ? cause.name : undefined,
      meta: err?.meta,
    });
    return null;
  } finally {
    await db.close().catch((closeError) => {
      console.error("GET CURRENT USER DB CLOSE FAILED:", closeError);
    });
  }
}
