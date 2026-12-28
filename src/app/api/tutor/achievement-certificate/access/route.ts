import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import {
  CERTIFICATE_BUCKET,
  supabaseStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can access their certificates." },
      { status: 403 }
    );
  }

  const achievementId =
    new URL(request.url).searchParams.get("achievementId")?.trim() ?? "";

  if (!achievementId) {
    return NextResponse.json(
      { success: false, error: "Achievement ID is required." },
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
        { success: false, error: "Certificate not found." },
        { status: 404 }
      );
    }

    const achievement = await db.orm.public.TutorAchievement
      .where({ id: achievementId })
      .first();

    if (
      !achievement ||
      achievement.tutorProfileId !== profile.id ||
      achievement.archivedAt !== null ||
      typeof achievement.evidenceRef !== "string" ||
      !achievement.evidenceRef.startsWith(
        `${profile.id}/${achievement.id}/`
      )
    ) {
      return NextResponse.json(
        { success: false, error: "Certificate not found." },
        { status: 404 }
      );
    }

    const { data, error } = await supabaseStorage.storage
      .from(CERTIFICATE_BUCKET)
      .createSignedUrl(achievement.evidenceRef, 60, {
        download: true,
      });

    if (error || !data?.signedUrl) {
      console.error("CERTIFICATE SIGNED URL FAILED:", error?.message);
      return NextResponse.json(
        { success: false, error: "Unable to create certificate access link." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      signedUrl: data.signedUrl,
      expiresInSeconds: 60,
    });
  } catch (error) {
    console.error("CERTIFICATE ACCESS FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to access certificate." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("CERTIFICATE ACCESS DB CLOSE FAILED:", error);
    });
  }
}
