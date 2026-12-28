import { NextResponse } from "next/server";
import { createDb } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-session";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, error: "Admin authentication required." },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;
  const currentPassword =
    typeof data.currentPassword === "string" ? data.currentPassword : "";
  const newPassword =
    typeof data.newPassword === "string" ? data.newPassword : "";

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      {
        success: false,
        error: "Current password and new password are required.",
      },
      { status: 400 }
    );
  }

  if (newPassword.length < 12 || newPassword.length > 128) {
    return NextResponse.json(
      {
        success: false,
        error: "New password must be between 12 and 128 characters.",
      },
      { status: 400 }
    );
  }

  if (currentPassword === newPassword) {
    return NextResponse.json(
      {
        success: false,
        error: "New password must differ from the current password.",
      },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const user = await db.orm.public.User
      .where({ id: admin.id })
      .first();

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Admin account not found." },
        { status: 404 }
      );
    }

    const record = user as {
      id: string;
      passwordHash: string;
      role: string;
      sessionVersion: number;
    };
    const recordSessionVersion = record.sessionVersion;

    if (record.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "Admin authentication required." },
        { status: 403 }
      );
    }

    const currentPasswordValid = await verifyPassword(
      currentPassword,
      record.passwordHash
    );

    if (!currentPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    await db.transaction(async (tx) => {
      const updated = await tx.orm.public.User
        .where({ id: admin.id, sessionVersion: recordSessionVersion })
        .select("id")
        .update({
          passwordHash: newPasswordHash,
          sessionVersion: recordSessionVersion + 1,
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        throw new Error("ADMIN_SESSION_VERSION_CONFLICT");
      }
    });

    const response = NextResponse.json({
      success: true,
      message: "Password changed. Please sign in again.",
    });

    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "ADMIN_SESSION_VERSION_CONFLICT"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Admin session changed. Sign in again and retry.",
        },
        { status: 409 }
      );
    }

    console.error("ADMIN PASSWORD CHANGE FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Password change failed. Please try again." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN PASSWORD CHANGE DB CLOSE FAILED:", error);
    });
  }
}
