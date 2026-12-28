import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

const CATEGORIES = [
  "QUALIFICATION_AWARD",
  "COMPETITIVE_EXAM",
  "STUDENT_SUCCESS",
] as const;

function optionalText(value: unknown, maxLength = 500): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text ? text.slice(0, maxLength) : null;
}

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can manage their achievements." },
      { status: 403 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const profile = await db.orm.public.TutorProfile
      .where({ userId: user.id })
      .first();

    if (!profile) {
      return NextResponse.json(
        { success: true, achievements: [] },
        { status: 200 }
      );
    }

    const achievements = await db.orm.public.TutorAchievement
      .where({ tutorProfileId: profile.id })
      .all();

    return NextResponse.json({ success: true, achievements });
  } catch (error) {
    console.error("TUTOR ACHIEVEMENTS GET FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to load achievements." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("TUTOR ACHIEVEMENTS DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can add achievements." },
      { status: 403 }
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

  if ("verificationStatus" in data) {
    return NextResponse.json(
      {
        success: false,
        error: "Verification status can only be changed through an authorized review process.",
      },
      { status: 400 }
    );
  }

  if (
    typeof data.category !== "string" ||
    !CATEGORIES.includes(data.category as (typeof CATEGORIES)[number])
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid achievement category." },
      { status: 400 }
    );
  }

  if (
    typeof data.title !== "string" ||
    !data.title.trim() ||
    data.title.trim().length > 160
  ) {
    return NextResponse.json(
      { success: false, error: "Title is required and must be at most 160 characters." },
      { status: 400 }
    );
  }

  if (
    data.year !== undefined &&
    data.year !== null &&
    data.year !== "" &&
    (
      typeof data.year !== "number" ||
      !Number.isInteger(data.year) ||
      data.year < 1900 ||
      data.year > new Date().getFullYear() + 1
    )
  ) {
    return NextResponse.json(
      { success: false, error: "Year must be a valid year." },
      { status: 400 }
    );
  }

  if (data.isPublic !== undefined && typeof data.isPublic !== "boolean") {
    return NextResponse.json(
      { success: false, error: "isPublic must be a boolean." },
      { status: 400 }
    );
  }

  if (
    data.studentConsentGranted !== undefined &&
    typeof data.studentConsentGranted !== "boolean"
  ) {
    return NextResponse.json(
      { success: false, error: "Student consent must be a boolean." },
      { status: 400 }
    );
  }

  const isStudentStory = data.category === "STUDENT_SUCCESS";
  const isPublic = data.isPublic === true;
  const consentGranted = isStudentStory && data.studentConsentGranted === true;

  if (isStudentStory && isPublic && !consentGranted) {
    return NextResponse.json(
      {
        success: false,
        error: "Explicit student consent is required before publishing a student success story.",
      },
      { status: 400 }
    );
  }

  if (data.evidenceRef !== undefined) {
    return NextResponse.json(
      {
        success: false,
        error: "Certificate evidence must be uploaded through the secure certificate upload endpoint.",
      },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const profile = await db.orm.public.TutorProfile
      .where({ userId: user.id })
      .first();

    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Complete your tutor profile first." },
        { status: 400 }
      );
    }

    const achievement = await db.orm.public.TutorAchievement.create({
      tutorProfileId: profile.id,
      category: data.category,
      title: data.title.trim(),
      institution: optionalText(data.institution, 160),
      examName: optionalText(data.examName, 120),
      year: typeof data.year === "number" ? data.year : null,
      result: optionalText(data.result, 200),
      description: optionalText(data.description, 2000),
      isPublic,
      studentConsentGranted: consentGranted,
      studentConsentRecordedAt: consentGranted
        ? Temporal.Now.instant()
        : null,
      studentDisplayName: consentGranted
        ? optionalText(data.studentDisplayName, 100)
        : null,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Achievement submitted for review.",
        achievement,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("TUTOR ACHIEVEMENTS POST FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to save achievement." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("TUTOR ACHIEVEMENTS DB CLOSE FAILED:", error);
    });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can edit achievements." },
      { status: 403 }
    );
  }

  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Achievement id is required." },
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

  if ("verificationStatus" in data || "tutorProfileId" in data) {
    return NextResponse.json(
      {
        success: false,
        error: "Verification status and ownership cannot be changed through this endpoint.",
      },
      { status: 400 }
    );
  }

  if (
    data.category !== undefined &&
    (
      typeof data.category !== "string" ||
      !CATEGORIES.includes(data.category as (typeof CATEGORIES)[number])
    )
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid achievement category." },
      { status: 400 }
    );
  }

  if (
    data.title !== undefined &&
    (
      typeof data.title !== "string" ||
      !data.title.trim() ||
      data.title.trim().length > 160
    )
  ) {
    return NextResponse.json(
      { success: false, error: "Title must be non-empty and at most 160 characters." },
      { status: 400 }
    );
  }

  if (
    data.year !== undefined &&
    data.year !== null &&
    data.year !== "" &&
    (
      typeof data.year !== "number" ||
      !Number.isInteger(data.year) ||
      data.year < 1900 ||
      data.year > new Date().getFullYear() + 1
    )
  ) {
    return NextResponse.json(
      { success: false, error: "Year must be a valid year." },
      { status: 400 }
    );
  }

  if (data.isPublic !== undefined && typeof data.isPublic !== "boolean") {
    return NextResponse.json(
      { success: false, error: "isPublic must be a boolean." },
      { status: 400 }
    );
  }

  if (
    data.studentConsentGranted !== undefined &&
    typeof data.studentConsentGranted !== "boolean"
  ) {
    return NextResponse.json(
      { success: false, error: "Student consent must be a boolean." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const profile = await db.orm.public.TutorProfile
      .where({ userId: user.id })
      .first();

    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Tutor profile not found." },
        { status: 404 }
      );
    }

    const existing = await db.orm.public.TutorAchievement
      .where({ id })
      .first();

    if (!existing || existing.tutorProfileId !== profile.id) {
      return NextResponse.json(
        { success: false, error: "Achievement not found." },
        { status: 404 }
      );
    }

    if (existing.archivedAt !== null) {
      return NextResponse.json(
        {
          success: false,
          error: "Archived achievements cannot be edited. Restore it first.",
        },
        { status: 409 }
      );
    }

    const category = data.category === undefined
      ? existing.category
      : data.category;

    const isPublic = data.isPublic === undefined
      ? existing.isPublic
      : data.isPublic;

    const isStudentStory = category === "STUDENT_SUCCESS";

    const consentGranted = isStudentStory
      ? data.studentConsentGranted === undefined
        ? existing.studentConsentGranted
        : data.studentConsentGranted
      : false;

    if (isStudentStory && isPublic && !consentGranted) {
      return NextResponse.json(
        {
          success: false,
          error: "Student consent is required before publishing this story.",
        },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {
      updatedAt: Temporal.Now.instant(),
    };

    if (data.category !== undefined) updates.category = category;
    if (data.title !== undefined) updates.title = data.title.trim();
    if (data.institution !== undefined) {
      updates.institution = optionalText(data.institution, 160);
    }
    if (data.examName !== undefined) {
      updates.examName = optionalText(data.examName, 120);
    }
    if (data.year !== undefined) {
      updates.year = typeof data.year === "number" ? data.year : null;
    }
    if (data.result !== undefined) {
      updates.result = optionalText(data.result, 200);
    }
    if (data.description !== undefined) {
      updates.description = optionalText(data.description, 2000);
    }
    if (data.isPublic !== undefined) updates.isPublic = isPublic;

    if (
      data.category !== undefined ||
      data.studentConsentGranted !== undefined
    ) {
      updates.studentConsentGranted = consentGranted;
      updates.studentConsentRecordedAt = consentGranted
        ? (
            data.studentConsentGranted === true
              ? Temporal.Now.instant()
              : existing.studentConsentRecordedAt
          )
        : null;

      updates.studentDisplayName = consentGranted
        ? (
            data.studentDisplayName !== undefined
              ? optionalText(data.studentDisplayName, 100)
              : existing.studentDisplayName
          )
        : null;
    } else if (
      data.studentDisplayName !== undefined &&
      consentGranted
    ) {
      updates.studentDisplayName = optionalText(
        data.studentDisplayName,
        100
      );
    }

    const achievement = await db.orm.public.TutorAchievement
      .where({ id })
      .update(updates);

    return NextResponse.json({
      success: true,
      message: "Achievement updated. Verification status is unchanged.",
      achievement,
    });
  } catch (error) {
    console.error("TUTOR ACHIEVEMENTS PATCH FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to update achievement." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("TUTOR ACHIEVEMENTS PATCH DB CLOSE FAILED:", error);
    });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can delete achievements." },
      { status: 403 }
    );
  }

  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Achievement id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const profile = await db.orm.public.TutorProfile
      .where({ userId: user.id })
      .first();

    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Tutor profile not found." },
        { status: 404 }
      );
    }

    const existing = await db.orm.public.TutorAchievement
      .where({ id })
      .first();

    if (!existing || existing.tutorProfileId !== profile.id) {
      return NextResponse.json(
        { success: false, error: "Achievement not found." },
        { status: 404 }
      );
    }

    const restore = new URL(request.url).searchParams.get("restore") === "true";

    if (restore && existing.archivedAt === null) {
      return NextResponse.json(
        { success: false, error: "Achievement is already active." },
        { status: 409 }
      );
    }

    if (!restore && existing.archivedAt !== null) {
      return NextResponse.json(
        { success: false, error: "Achievement is already archived." },
        { status: 409 }
      );
    }

    const updated = await db.orm.public.TutorAchievement
      .where({
        id,
        tutorProfileId: profile.id,
        archivedAt: existing.archivedAt,
      })
      .select("id")
      .update({
        archivedAt: restore ? null : Temporal.Now.instant(),
        updatedAt: Temporal.Now.instant(),
      });

    const updatedRows = Array.isArray(updated)
      ? updated
      : updated
        ? [updated]
        : [];

    if (updatedRows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Achievement was already changed. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: restore
        ? "Achievement restored successfully."
        : "Achievement archived successfully.",
    });
  } catch (error) {
    console.error("TUTOR ACHIEVEMENTS DELETE FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to update achievement archive status." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("TUTOR ACHIEVEMENTS DELETE DB CLOSE FAILED:", error);
    });
  }
}
