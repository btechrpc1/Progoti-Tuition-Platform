import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

class AccountStatusError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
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

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 },
    );
  }

  const requestedStatus = (body as Record<string, unknown>).status;

  if (requestedStatus !== "ACTIVE" && requestedStatus !== "SUSPENDED") {
    return NextResponse.json(
      { success: false, error: "Status must be ACTIVE or SUSPENDED." },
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
        throw new AccountStatusError("User not found.", 404);
      }

      if (!["TUTOR", "STUDENT", "PARENT"].includes(user.role)) {
        throw new AccountStatusError(
          "Admin accounts cannot be changed here.",
          403,
        );
      }

      if (user.status === "DELETED") {
        throw new AccountStatusError(
          "Deleted accounts cannot be reactivated.",
          409,
        );
      }

      if (user.status === requestedStatus) {
        throw new AccountStatusError(
          `Account is already ${requestedStatus.toLowerCase()}.`,
          409,
        );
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
          status: requestedStatus,
          sessionVersion: user.sessionVersion + 1,
          updatedAt: Temporal.Now.instant(),
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        throw new AccountStatusError(
          "Account was changed by another request. Refresh and try again.",
          409,
        );
      }

      return {
        id: user.id,
        status: requestedStatus,
        sessionVersion: user.sessionVersion + 1,
      };
    });

    return NextResponse.json({
      success: true,
      message:
        result.status === "SUSPENDED"
          ? "Account suspended successfully."
          : "Account reactivated successfully.",
      user: result,
    });
  } catch (error) {
    if (error instanceof AccountStatusError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status },
      );
    }

    console.error("ADMIN USER STATUS UPDATE FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to update account status." },
      { status: 500 },
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN USER STATUS DB CLOSE FAILED:", error);
    });
  }
}
