import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

class VerificationError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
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
      { status: 401 }
    );
  }

  const { id } = await context.params;

  if (!id || id.length > 100) {
    return NextResponse.json(
      { success: false, error: "Invalid achievement ID." },
      { status: 400 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;
  const newStatus = data.status;

  if (newStatus !== "VERIFIED" && newStatus !== "UNVERIFIED") {
    return NextResponse.json(
      { success: false, error: "Status must be VERIFIED or UNVERIFIED." },
      { status: 400 }
    );
  }

  if (
    data.note !== undefined &&
    data.note !== null &&
    typeof data.note !== "string"
  ) {
    return NextResponse.json(
      { success: false, error: "Review note must be text." },
      { status: 400 }
    );
  }

  const note =
    typeof data.note === "string" ? data.note.trim() : "";

  if (note.length > 500) {
    return NextResponse.json(
      { success: false, error: "Review note must be at most 500 characters." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const achievement = await tx.orm.public.TutorAchievement
        .where({ id })
        .first();

      if (!achievement) {
        throw new VerificationError("Achievement not found.", 404);
      }

      if (achievement.archivedAt !== null) {
        throw new VerificationError(
          "Archived achievements cannot be reviewed. Restore it first.",
          409
        );
      }

      if (achievement.verificationStatus !== "PENDING") {
        throw new VerificationError(
          "Achievement has already been reviewed. Refresh the list.",
          409
        );
      }

      const updated = await tx.orm.public.TutorAchievement
        .where({ id, verificationStatus: "PENDING", archivedAt: null })
        .select("id")
        .update({
          verificationStatus: newStatus,
          updatedAt: Temporal.Now.instant(),
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        throw new VerificationError(
          "Achievement was already changed. Refresh and try again.",
          409
        );
      }

      await tx.orm.public.TutorAchievementVerificationAudit.create({
        achievementId: id,
        reviewerId: admin.id,
        previousStatus: "PENDING",
        newStatus,
        note: note || null,
        createdAt: Temporal.Now.instant(),
      });

      return { id, verificationStatus: newStatus };
    });

    return NextResponse.json({
      success: true,
      message: "Achievement review saved and audited.",
      achievement: result,
    });
  } catch (error) {
    if (error instanceof VerificationError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }

    console.error("ADMIN ACHIEVEMENT VERIFICATION FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to save verification decision." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN VERIFICATION DB CLOSE FAILED:", error);
    });
  }
}
