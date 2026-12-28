import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    if (user.role === "TUTOR") {
      const profile = await db.orm.public.TutorProfile
        .where({ userId: user.id })
        .first();

      return NextResponse.json({
        success: true,
        role: user.role,
        user,
        profile: profile ?? null,
      });
    }

    if (user.role === "STUDENT") {
      const profile = await db.orm.public.StudentProfile
        .where({ userId: user.id })
        .first();

      return NextResponse.json({
        success: true,
        role: user.role,
        user,
        profile: profile ?? null,
      });
    }

    const profile = await db.orm.public.ParentProfile
      .where({ userId: user.id })
      .first();

    return NextResponse.json({
      success: true,
      role: user.role,
      user,
      profile: profile ?? null,
    });
  } catch (error) {
    console.error("PROFILE GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load profile.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("PROFILE GET DB CLOSE FAILED:", closeError);
    });
  }
}


export async function PUT(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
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

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;
  const db = createDb();

  try {
    await db.connect();

    if (user.role === "TUTOR") {
      const updateData: Record<string, unknown> = {};

      if (data.bio !== undefined) {
        if (data.bio !== null && typeof data.bio !== "string") {
          return NextResponse.json(
            { success: false, error: "Bio must be a string or null." },
            { status: 400 }
          );
        }
        updateData.bio = data.bio === null ? null : data.bio.trim();
      }

      if (data.subjects !== undefined) {
        if (data.subjects !== null && typeof data.subjects !== "string") {
          return NextResponse.json(
            { success: false, error: "Subjects must be a string or null." },
            { status: 400 }
          );
        }
        updateData.subjects =
          data.subjects === null ? null : data.subjects.trim();
      }

      if (data.experienceYears !== undefined) {
        if (
          data.experienceYears !== null &&
          (
            typeof data.experienceYears !== "number" ||
            !Number.isInteger(data.experienceYears) ||
            data.experienceYears < 0 ||
            data.experienceYears > 80
          )
        ) {
          return NextResponse.json(
            {
              success: false,
              error: "Experience years must be an integer from 0 to 80.",
            },
            { status: 400 }
          );
        }
        updateData.experienceYears = data.experienceYears;
      }

      if (data.qualification !== undefined) {
        if (
          data.qualification !== null &&
          typeof data.qualification !== "string"
        ) {
          return NextResponse.json(
            { success: false, error: "Qualification must be a string or null." },
            { status: 400 }
          );
        }

        const qualification =
          data.qualification === null ? null : data.qualification.trim();

        if (qualification !== null && qualification.length > 200) {
          return NextResponse.json(
            { success: false, error: "Qualification must be 200 characters or fewer." },
            { status: 400 }
          );
        }

        updateData.qualification = qualification || null;
      }

      if (data.teachingLanguage !== undefined) {
        if (
          data.teachingLanguage !== null &&
          typeof data.teachingLanguage !== "string"
        ) {
          return NextResponse.json(
            { success: false, error: "Teaching language must be a string or null." },
            { status: 400 }
          );
        }

        const teachingLanguage =
          data.teachingLanguage === null ? null : data.teachingLanguage.trim();

        if (teachingLanguage !== null && teachingLanguage.length > 120) {
          return NextResponse.json(
            { success: false, error: "Teaching language must be 120 characters or fewer." },
            { status: 400 }
          );
        }

        updateData.teachingLanguage = teachingLanguage || null;
      }

      if (Object.keys(updateData).length === 0) {
        return NextResponse.json(
          { success: false, error: "No profile fields provided." },
          { status: 400 }
        );
      }

      const profile = await db.orm.public.TutorProfile
        .where({ userId: user.id })
        .first();

      if (!profile) {
        return NextResponse.json(
          { success: false, error: "Tutor profile not found." },
          { status: 404 }
        );
      }

      const updatedProfile = await db.orm.public.TutorProfile
        .where({ id: profile.id })
        .update(updateData);

      return NextResponse.json({
        success: true,
        role: user.role,
        profile: updatedProfile,
      });
    }

    if (user.role === "STUDENT") {
      const updateData: Record<string, unknown> = {};

      if (data.className !== undefined) {
        if (data.className !== null && typeof data.className !== "string") {
          return NextResponse.json(
            {
              success: false,
              error: "Class name must be a string or null.",
            },
            { status: 400 }
          );
        }
        updateData.className =
          data.className === null ? null : data.className.trim();
      }

      if (data.school !== undefined) {
        if (data.school !== null && typeof data.school !== "string") {
          return NextResponse.json(
            { success: false, error: "School must be a string or null." },
            { status: 400 }
          );
        }
        updateData.school =
          data.school === null ? null : data.school.trim();
      }

      if (Object.keys(updateData).length === 0) {
        return NextResponse.json(
          { success: false, error: "No profile fields provided." },
          { status: 400 }
        );
      }

      const profile = await db.orm.public.StudentProfile
        .where({ userId: user.id })
        .first();

      if (!profile) {
        return NextResponse.json(
          { success: false, error: "Student profile not found." },
          { status: 404 }
        );
      }

      const updatedProfile = await db.orm.public.StudentProfile
        .where({ id: profile.id })
        .update(updateData);

      return NextResponse.json({
        success: true,
        role: user.role,
        profile: updatedProfile,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: "Parent profile fields are not available yet.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error("PROFILE UPDATE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to update profile.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("PROFILE UPDATE DB CLOSE FAILED:", closeError);
    });
  }
}
