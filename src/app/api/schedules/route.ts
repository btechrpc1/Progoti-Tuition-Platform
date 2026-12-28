import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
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

  if (user.role !== "TUTOR") {
    return NextResponse.json(
      { success: false, error: "Only tutors can access schedules." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const batchId = url.searchParams.get("batchId")?.trim() ?? "";

  if (!batchId) {
    return NextResponse.json(
      { success: false, error: "Batch id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const batch = await db.orm.public.Batch
      .where({
        id: batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Batch not found." },
        { status: 404 }
      );
    }

    const schedules = await db.orm.public.Schedule
      .where({ batchId })
      .all();

    return NextResponse.json({
      success: true,
      batch: {
        id: batch.id,
        name: batch.name,
        status: batch.status,
      },
      count: schedules.length,
      schedules,
    });
  } catch (error) {
    console.error("SCHEDULES GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load schedules.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("SCHEDULES GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can create schedules." },
      { status: 403 }
    );
  }

  let body: {
    batchId?: unknown;
    dayOfWeek?: unknown;
    startTime?: unknown;
    endTime?: unknown;
    mode?: unknown;
    location?: unknown;
    meetingUrl?: unknown;
    status?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const batchId = String(body.batchId ?? "").trim();
  const dayOfWeek = String(body.dayOfWeek ?? "").trim().toUpperCase();
  const startTime = String(body.startTime ?? "").trim();
  const endTime = String(body.endTime ?? "").trim();
  const mode = String(body.mode ?? "OFFLINE").trim().toUpperCase();
  const status = String(body.status ?? "ACTIVE").trim().toUpperCase();

  const optionalText = (value: unknown) => {
    const text = String(value ?? "").trim();
    return text || null;
  };

  const location = optionalText(body.location);
  const meetingUrl = optionalText(body.meetingUrl);

  if (!batchId || !dayOfWeek || !startTime || !endTime) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Batch id, day of week, start time and end time are required.",
      },
      { status: 400 }
    );
  }

  const allowedDays = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ];

  if (!allowedDays.includes(dayOfWeek)) {
    return NextResponse.json(
      { success: false, error: "Invalid day of week." },
      { status: 400 }
    );
  }

  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
    return NextResponse.json(
      {
        success: false,
        error: "Time must use HH:mm format.",
      },
      { status: 400 }
    );
  }

  if (startTime >= endTime) {
    return NextResponse.json(
      {
        success: false,
        error: "End time must be after start time.",
      },
      { status: 400 }
    );
  }

  if (!["OFFLINE", "ONLINE", "HYBRID"].includes(mode)) {
    return NextResponse.json(
      { success: false, error: "Invalid schedule mode." },
      { status: 400 }
    );
  }

  if (!["ACTIVE", "CANCELLED"].includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid schedule status." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const batch = await db.orm.public.Batch
      .where({
        id: batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Batch not found." },
        { status: 404 }
      );
    }

    const existing = await db.orm.public.Schedule
      .where({
        batchId,
        dayOfWeek,
        startTime,
      })
      .first();

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: "A schedule already exists for this batch and time.",
          schedule: existing,
        },
        { status: 409 }
      );
    }

    const schedule = await db.orm.public.Schedule.create({
      batchId,
      dayOfWeek,
      startTime,
      endTime,
      mode,
      location,
      meetingUrl,
      status,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Schedule created successfully.",
        schedule,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SCHEDULES POST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to create schedule.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("SCHEDULES POST DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can update schedules." },
      { status: 403 }
    );
  }

  let body: {
    id?: unknown;
    dayOfWeek?: unknown;
    startTime?: unknown;
    endTime?: unknown;
    mode?: unknown;
    location?: unknown;
    meetingUrl?: unknown;
    status?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const id = String(body.id ?? "").trim();

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Schedule id is required." },
      { status: 400 }
    );
  }

  const dayOfWeek = String(body.dayOfWeek ?? "").trim().toUpperCase();
  const startTime = String(body.startTime ?? "").trim();
  const endTime = String(body.endTime ?? "").trim();
  const mode = String(body.mode ?? "OFFLINE").trim().toUpperCase();
  const status = String(body.status ?? "ACTIVE").trim().toUpperCase();

  const optionalText = (value: unknown) => {
    const text = String(value ?? "").trim();
    return text || null;
  };

  const location = optionalText(body.location);
  const meetingUrl = optionalText(body.meetingUrl);

  const allowedDays = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ];

  if (!allowedDays.includes(dayOfWeek)) {
    return NextResponse.json(
      { success: false, error: "Invalid day of week." },
      { status: 400 }
    );
  }

  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
    return NextResponse.json(
      {
        success: false,
        error: "Time must use HH:mm format.",
      },
      { status: 400 }
    );
  }

  if (startTime >= endTime) {
    return NextResponse.json(
      {
        success: false,
        error: "End time must be after start time.",
      },
      { status: 400 }
    );
  }

  if (!["OFFLINE", "ONLINE", "HYBRID"].includes(mode)) {
    return NextResponse.json(
      { success: false, error: "Invalid schedule mode." },
      { status: 400 }
    );
  }

  if (!["ACTIVE", "CANCELLED"].includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid schedule status." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.Schedule
      .where({ id })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Schedule not found." },
        { status: 404 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({
        id: existing.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Schedule not found." },
        { status: 404 }
      );
    }

    const duplicate = await db.orm.public.Schedule
      .where({
        batchId: existing.batchId,
        dayOfWeek,
        startTime,
      })
      .first();

    if (duplicate && duplicate.id !== id) {
      return NextResponse.json(
        {
          success: false,
          error: "A schedule already exists for this batch and time.",
        },
        { status: 409 }
      );
    }

    const schedule = await db.orm.public.Schedule
      .where({ id })
      .update({
        dayOfWeek,
        startTime,
        endTime,
        mode,
        location,
        meetingUrl,
        status,
        updatedAt: Temporal.Now.instant(),
      });

    return NextResponse.json({
      success: true,
      message: "Schedule updated successfully.",
      schedule,
    });
  } catch (error) {
    console.error("SCHEDULES PATCH FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to update schedule.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("SCHEDULES PATCH DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can delete schedules." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Schedule id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.Schedule
      .where({ id })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Schedule not found." },
        { status: 404 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({
        id: existing.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Schedule not found." },
        { status: 404 }
      );
    }

    await db.orm.public.Schedule
      .where({ id })
      .delete();

    return NextResponse.json({
      success: true,
      message: "Schedule deleted successfully.",
    });
  } catch (error) {
    console.error("SCHEDULES DELETE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to delete schedule.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("SCHEDULES DELETE DB CLOSE FAILED:", closeError);
    });
  }
}
