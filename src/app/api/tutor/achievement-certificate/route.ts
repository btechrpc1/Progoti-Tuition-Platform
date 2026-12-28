import { randomUUID } from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import {
  CERTIFICATE_BUCKET,
  supabaseStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function hasValidSignature(
  bytes: Uint8Array,
  mimeType: string
): boolean {
  if (mimeType === "application/pdf") {
    return Buffer.from(bytes.subarray(0, 5)).toString() === "%PDF-";
  }

  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return Buffer.from(bytes.subarray(0, 8)).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
  }

  if (mimeType === "image/webp") {
    return (
      Buffer.from(bytes.subarray(0, 4)).toString() === "RIFF" &&
      Buffer.from(bytes.subarray(8, 12)).toString() === "WEBP"
    );
  }

  return false;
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
      { success: false, error: "Only tutors can upload certificates." },
      { status: 403 }
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const achievementId = formData.get("achievementId");
  const file = formData.get("file");

  if (
    typeof achievementId !== "string" ||
    !achievementId.trim() ||
    !(file instanceof File)
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Achievement ID and certificate file are required.",
      },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { success: false, error: "File must be between 1 byte and 10 MB." },
      { status: 400 }
    );
  }

  const extension = ALLOWED_TYPES[file.type];

  if (!extension) {
    return NextResponse.json(
      {
        success: false,
        error: "Only PDF, JPEG, PNG, and WebP files are allowed.",
      },
      { status: 400 }
    );
  }

  let bytes: Uint8Array;

  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to read the uploaded file." },
      { status: 400 }
    );
  }

  if (!hasValidSignature(bytes, file.type)) {
    return NextResponse.json(
      {
        success: false,
        error: "File contents do not match the declared file type.",
      },
      { status: 400 }
    );
  }

  const db = createDb();
  let uploadedPath: string | null = null;
  let achievementChanged = false;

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

    const achievement = await db.orm.public.TutorAchievement
      .where({ id: achievementId.trim() })
      .first();

    if (
      !achievement ||
      achievement.tutorProfileId !== profile.id ||
      achievement.archivedAt !== null
    ) {
      return NextResponse.json(
        { success: false, error: "Achievement not found." },
        { status: 404 }
      );
    }

    const path =
      `${profile.id}/${achievement.id}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabaseStorage.storage
      .from(CERTIFICATE_BUCKET)
      .upload(path, Buffer.from(bytes), {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("CERTIFICATE STORAGE UPLOAD FAILED:", uploadError.message);
      return NextResponse.json(
        {
          success: false,
          error: "Certificate storage upload failed. Check private bucket configuration.",
        },
        { status: 502 }
      );
    }

    uploadedPath = path;

    const previousEvidenceRef = achievement.evidenceRef;

    const updated = await db.orm.public.TutorAchievement
      .where({
        id: achievement.id,
        tutorProfileId: profile.id,
        archivedAt: null,
        evidenceRef: previousEvidenceRef,
      })
      .select("id")
      .update({
        evidenceRef: path,
        updatedAt: Temporal.Now.instant(),
      });

    const updatedRows = Array.isArray(updated)
      ? updated
      : updated
        ? [updated]
        : [];

    if (updatedRows.length === 0) {
      achievementChanged = true;
      throw new Error("Achievement changed during certificate upload.");
    }

    uploadedPath = null;

    if (
      typeof previousEvidenceRef === "string" &&
      previousEvidenceRef !== path &&
      previousEvidenceRef.startsWith(`${profile.id}/${achievement.id}/`)
    ) {
      const { error: cleanupError } = await supabaseStorage.storage
        .from(CERTIFICATE_BUCKET)
        .remove([previousEvidenceRef]);

      if (cleanupError) {
        console.error(
          "PREVIOUS CERTIFICATE CLEANUP FAILED:",
          cleanupError.message
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Certificate uploaded privately. Verification status is unchanged.",
        fileName: file.name.slice(0, 180),
      },
      { status: 201 }
    );
  } catch (error) {
    if (uploadedPath) {
      await supabaseStorage.storage
        .from(CERTIFICATE_BUCKET)
        .remove([uploadedPath])
        .catch(() => ({ data: null, error: null }));
    }

    if (achievementChanged) {
      return NextResponse.json(
        {
          success: false,
          error: "Achievement changed during certificate upload. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    console.error("CERTIFICATE UPLOAD FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to save certificate." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("CERTIFICATE UPLOAD DB CLOSE FAILED:", error);
    });
  }
}
