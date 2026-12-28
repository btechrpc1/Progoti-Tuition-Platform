import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

class AccountDeleteError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 },
    );
  }

  const { id } = await context.params;

  if (!id || id.length > 128 || id === admin.id) {
    return NextResponse.json(
      { success: false, error: "Invalid target user." },
      { status: 400 },
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const user = (await tx.orm.public.User.where({ id }).first()) as {
        id: string;
        role: string;
        status: string;
        sessionVersion: number;
      } | null;

      if (!user) {
        throw new AccountDeleteError("User not found.", 404);
      }

      if (!["TUTOR", "STUDENT", "PARENT"].includes(user.role)) {
        throw new AccountDeleteError(
          "Admin accounts cannot be deleted here.",
          403,
        );
      }

      if (user.status === "DELETED") {
        throw new AccountDeleteError("Account is already deleted.", 409);
      }

      const updated = await tx.orm.public.User
        .where({
          id,
          role: user.role,
          status: user.status,
          sessionVersion: user.sessionVersion,
        })
        .select("id")
        .update({
          status: "DELETED",
          sessionVersion: user.sessionVersion + 1,
          updatedAt: Temporal.Now.instant(),
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        throw new AccountDeleteError(
          "Account was changed by another request. Refresh and try again.",
          409,
        );
      }

      return {
        id: user.id,
        status: "DELETED",
        sessionVersion: user.sessionVersion + 1,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Account moved to deleted state. Historical records are retained.",
      user: result,
    });
  } catch (error) {
    if (error instanceof AccountDeleteError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status },
      );
    }

    console.error("ADMIN USER SOFT DELETE FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to delete account." },
      { status: 500 },
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN USER DELETE DB CLOSE FAILED:", error);
    });
  }
}
