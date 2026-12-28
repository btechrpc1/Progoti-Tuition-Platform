import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";
import {
  CERTIFICATE_BUCKET,
  supabaseStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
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

  const db = createDb();

  try {
    await db.connect();

    const achievement = await db.orm.public.TutorAchievement
      .where({ id })
      .first();

    if (
      !achievement ||
      typeof achievement.evidenceRef !== "string" ||
      !achievement.evidenceRef.startsWith(
        `${achievement.tutorProfileId}/${achievement.id}/`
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
      console.error("ADMIN CERTIFICATE SIGNED URL FAILED:", error?.message);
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
    console.error("ADMIN CERTIFICATE ACCESS FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to access certificate." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN CERTIFICATE DB CLOSE FAILED:", error);
    });
  }
}
