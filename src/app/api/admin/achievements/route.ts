import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

export async function GET() {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const pending = await db.orm.public.TutorAchievement
      .where({ verificationStatus: "PENDING", archivedAt: null })
      .all();

    const achievements = await Promise.all(
      pending.map(async (item) => {
        const profile = await db.orm.public.TutorProfile
          .where({ id: item.tutorProfileId })
          .first();

        const tutor = profile
          ? await db.orm.public.User.where({ id: profile.userId }).first()
          : null;

        return {
          id: item.id,
          category: item.category,
          title: item.title,
          institution: item.institution,
          examName: item.examName,
          year: item.year,
          result: item.result,
          description: item.description,
          verificationStatus: item.verificationStatus,
          createdAt: item.createdAt,
          hasEvidence: Boolean(item.evidenceRef),
          tutor: tutor
            ? {
                id: tutor.id,
                name: tutor.name,
                email: tutor.email,
              }
            : null,
        };
      })
    );

    return NextResponse.json({ success: true, achievements });
  } catch (error) {
    console.error("ADMIN ACHIEVEMENTS GET FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to load pending achievements." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN ACHIEVEMENTS DB CLOSE FAILED:", error);
    });
  }
}
