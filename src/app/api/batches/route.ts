import { Temporal } from "@js-temporal/polyfill";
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

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can access their batches." },
      { status: 403 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const batches = await db.orm.public.Batch
      .where({ tutorId: user.id })
      .all();

    return NextResponse.json({
      success: true,
      count: batches.length,
      batches,
    });
  } catch (error) {
    console.error("BATCHES GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load batches.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCHES GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can create batches." },
      { status: 403 }
    );
  }

  let body: {
    name?: unknown;
    subject?: unknown;
    className?: unknown;
    description?: unknown;
    schedule?: unknown;
    mode?: unknown;
  };

  try {
    const parsed: unknown = await request.json();

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return NextResponse.json(
        { success: false, error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    body = parsed as typeof body;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const name = String(body.name ?? "").trim();

  if (!name) {
    return NextResponse.json(
      { success: false, error: "Batch name is required." },
      { status: 400 }
    );
  }

  if (name.length > 120) {
    return NextResponse.json(
      { success: false, error: "Batch name is too long." },
      { status: 400 }
    );
  }

  const mode = String(body.mode ?? "OFFLINE").trim().toUpperCase();

  if (!["OFFLINE", "ONLINE", "HYBRID"].includes(mode)) {
    return NextResponse.json(
      { success: false, error: "Invalid batch mode." },
      { status: 400 }
    );
  }

  const optionalText = (value: unknown) => {
    const text = String(value ?? "").trim();
    return text || null;
  };

  const db = createDb();

  try {
    await db.connect();

    const batch = await db.orm.public.Batch.create({
      tutorId: user.id,
      name,
      subject: optionalText(body.subject),
      className: optionalText(body.className),
      description: optionalText(body.description),
      schedule: optionalText(body.schedule),
      mode,
      status: "ACTIVE",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Batch created successfully.",
        batch,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("BATCHES POST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to create batch.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCHES POST DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can update batches." },
      { status: 403 }
    );
  }

  let body: {
    id?: unknown;
    name?: unknown;
    subject?: unknown;
    className?: unknown;
    description?: unknown;
    schedule?: unknown;
    mode?: unknown;
    status?: unknown;
  };

  try {
    const parsed: unknown = await request.json();

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return NextResponse.json(
        { success: false, error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    body = parsed as typeof body;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const id = String(body.id ?? "").trim();

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Batch id is required." },
      { status: 400 }
    );
  }

  const name = String(body.name ?? "").trim();

  if (!name) {
    return NextResponse.json(
      { success: false, error: "Batch name is required." },
      { status: 400 }
    );
  }

  if (name.length > 120) {
    return NextResponse.json(
      { success: false, error: "Batch name is too long." },
      { status: 400 }
    );
  }

  const mode = String(body.mode ?? "OFFLINE").trim().toUpperCase();

  if (!["OFFLINE", "ONLINE", "HYBRID"].includes(mode)) {
    return NextResponse.json(
      { success: false, error: "Invalid batch mode." },
      { status: 400 }
    );
  }

  const status = String(body.status ?? "ACTIVE").trim().toUpperCase();

  if (!["ACTIVE", "ARCHIVED"].includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid batch status." },
      { status: 400 }
    );
  }

  const optionalText = (value: unknown) => {
    const text = String(value ?? "").trim();
    return text || null;
  };

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.Batch
      .where({
        id,
        tutorId: user.id,
      })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Batch not found." },
        { status: 404 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({ id, tutorId: user.id })
      .update({
        name,
        subject: optionalText(body.subject),
        className: optionalText(body.className),
        description: optionalText(body.description),
        schedule: optionalText(body.schedule),
        mode,
        status,
        updatedAt: Temporal.Now.instant()
      });

    return NextResponse.json({
      success: true,
      message: "Batch updated successfully.",
      batch,
    });
  } catch (error) {
    console.error("BATCHES PATCH FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to update batch.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCHES PATCH DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can archive batches." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";
  const restore = url.searchParams.get("restore") === "true";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Batch id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.Batch
      .where({
        id,
        tutorId: user.id,
      })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Batch not found." },
        { status: 404 }
      );
    }

    const status = restore ? "ACTIVE" : "ARCHIVED";

    const batch = await db.orm.public.Batch
      .where({
        id,
        tutorId: user.id,
      })
      .update({
        status,
        updatedAt: Temporal.Now.instant()
      });

    return NextResponse.json({
      success: true,
      message: restore
        ? "Batch restored successfully."
        : "Batch archived successfully.",
      batch,
    });
  } catch (error) {
    console.error("BATCHES DELETE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: restore
          ? "Unable to restore batch."
          : "Unable to archive batch.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCHES DELETE DB CLOSE FAILED:", closeError);
    });
  }
}
