import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (user.role !== "STUDENT") {
    return NextResponse.json(
      { success: false, error: "Only students can search tutors." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") ?? "").trim().slice(0, 100);
  const query = search.toLowerCase();
  const db = createDb();

  try {
    await db.connect();

    const users = await db.orm.public.User
      .where({ role: "TUTOR" })
      .all();

    const tutors = [];

    for (const tutor of users) {
      const profile = await db.orm.public.TutorProfile
        .where({ userId: tutor.id })
        .first();

      const verifiedRows = profile
        ? await db.orm.public.TutorAchievement
            .where({
              tutorProfileId: profile.id,
              isPublic: true,
              verificationStatus: "VERIFIED",
              archivedAt: null,
            })
            .all()
        : [];

      const achievements = verifiedRows
        .filter(
          (item) =>
            item.category !== "STUDENT_SUCCESS" ||
            item.studentConsentGranted === true
        )
        .map((item) => ({
          id: item.id,
          category: item.category,
          title: item.title,
          institution: item.institution,
          examName: item.examName,
          year: item.year,
          result: item.result,
          description: item.description,
          verificationStatus: item.verificationStatus,
        }));

      const publicProfile = {
        id: tutor.id,
        name: String(tutor.name ?? "Tutor"),
        bio: profile?.bio ?? null,
        subjects: profile?.subjects ?? null,
        experienceYears: profile?.experienceYears ?? null,
        qualification: profile?.qualification ?? null,
        teachingLanguage: profile?.teachingLanguage ?? null,
        achievements,
      };

      const searchableText = [
        publicProfile.name,
        publicProfile.bio,
        publicProfile.subjects,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (query && !searchableText.includes(query)) {
        continue;
      }

      tutors.push(publicProfile);
    }

    tutors.sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({
      success: true,
      count: tutors.length,
      tutors,
    });
  } catch (error) {
    console.error("TUTOR DIRECTORY GET FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load tutors." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("TUTOR DIRECTORY DB CLOSE FAILED:", error);
    });
  }
}
