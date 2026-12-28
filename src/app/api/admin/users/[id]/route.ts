import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 },
    );
  }

  const { id } = await params;

  if (!id || id.length > 128) {
    return NextResponse.json(
      { success: false, error: "Invalid user ID." },
      { status: 400 },
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const user = await db.orm.public.User.where({ id }).first();

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found." },
        { status: 404 },
      );
    }

    let profile: Record<string, unknown> | null = null;

    if (user.role === "TUTOR") {
      const row = await db.orm.public.TutorProfile
        .where({ userId: user.id })
        .first();

      profile = row
        ? {
            bio: row.bio,
            subjects: row.subjects,
            experienceYears: row.experienceYears,
            qualification: row.qualification,
            teachingLanguage: row.teachingLanguage,
          }
        : null;
    } else if (user.role === "STUDENT") {
      const row = await db.orm.public.StudentProfile
        .where({ userId: user.id })
        .first();

      profile = row
        ? {
            className: row.className,
            school: row.school,
          }
        : null;
    } else if (user.role === "PARENT") {
      const row = await db.orm.public.ParentProfile
        .where({ userId: user.id })
        .first();

      profile = row ? {} : null;
    }

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        profile,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("ADMIN USER PROFILE GET FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load user profile." },
      { status: 500 },
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN USER PROFILE DB CLOSE FAILED:", error);
    });
  }
}
