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

  if (user.role !== "STUDENT") {
    return NextResponse.json(
      { success: false, error: "Only students can access their classes." },
      { status: 403 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const enrollments = await db.orm.public.BatchStudent
      .where({ studentId: user.id, status: "ACTIVE" })
      .all();

    const batchIds = [...new Set(enrollments.map((item) => item.batchId))];

    if (batchIds.length === 0) {
      return NextResponse.json({
        success: true,
        count: 0,
        classes: [],
      });
    }

    const batches = await db.orm.public.Batch
      .where((item) => item.id.in(batchIds))
      .where({ status: "ACTIVE" })
      .all();

    const tutorIds = [...new Set(batches.map((item) => item.tutorId))];

    const [tutors, schedules] = await Promise.all([
      tutorIds.length > 0
        ? db.orm.public.User
            .where((item) => item.id.in(tutorIds))
            .where({ role: "TUTOR" })
            .all()
        : Promise.resolve([]),
      batches.length > 0
        ? db.orm.public.Schedule
            .where((item) => item.batchId.in(batches.map((batch) => batch.id)))
            .where({ status: "ACTIVE" })
            .all()
        : Promise.resolve([]),
    ]);

    const batchById = new Map(batches.map((item) => [item.id, item]));
    const tutorById = new Map(tutors.map((item) => [item.id, item]));
    const schedulesByBatchId = new Map<string, typeof schedules>();

    for (const schedule of schedules) {
      const scheduleBatchId = String(schedule.batchId);
      const existing = schedulesByBatchId.get(scheduleBatchId) ?? [];
      existing.push(schedule);
      schedulesByBatchId.set(scheduleBatchId, existing);
    }

    const classes = enrollments.flatMap((enrollment) => {
      const batch = batchById.get(enrollment.batchId);
      if (!batch) return [];

      const tutor = tutorById.get(batch.tutorId);
      if (!tutor) return [];

      return [{
        id: batch.id,
        name: batch.name,
        subject: batch.subject,
        className: batch.className,
        description: batch.description,
        schedule: batch.schedule,
        mode: batch.mode,
        enrollmentStatus: enrollment.status,
        joinedAt: enrollment.joinedAt,
        tutor: {
          id: tutor.id,
          name: tutor.name,
        },
        schedules: (schedulesByBatchId.get(String(batch.id)) ?? []).map((item) => ({
          id: item.id,
          dayOfWeek: item.dayOfWeek,
          startTime: item.startTime,
          endTime: item.endTime,
          mode: item.mode,
          location: item.location,
          meetingUrl: item.meetingUrl,
        })),
      }];
    });

    return NextResponse.json({
      success: true,
      count: classes.length,
      classes,
    });
  } catch (error) {
    console.error("STUDENT CLASSES GET FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load your classes." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("STUDENT CLASSES DB CLOSE FAILED:", error);
    });
  }
}
