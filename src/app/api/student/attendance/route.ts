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
      { success: false, error: "Only students can access their attendance." },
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
        summary: {
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
          attendancePercentage: 0,
        },
        attendance: [],
      });
    }

    const [batches, records] = await Promise.all([
      db.orm.public.Batch
        .where((item) => item.id.in(batchIds))
        .where({ status: "ACTIVE" })
        .all(),
      db.orm.public.Attendance
        .where({ studentId: user.id })
        .where((item) => item.batchId.in(batchIds))
        .all(),
    ]);

    const activeBatchIds = new Set(batches.map((item) => item.id));
    const batchNameById = new Map(
      batches.map((item) => [item.id, item.name])
    );

    const attendance = records
      .filter((record) => activeBatchIds.has(record.batchId))
      .map((record) => ({
        id: record.id,
        batchId: record.batchId,
        batchName: batchNameById.get(record.batchId) ?? "Class",
        attendanceDate: record.attendanceDate,
        status: record.status,
        note: record.note,
        createdAt: record.createdAt,
      }))
      .sort(
        (a, b) =>
          new Date(String(b.attendanceDate)).getTime() -
          new Date(String(a.attendanceDate)).getTime()
      );

    const present = attendance.filter((item) => item.status === "PRESENT").length;
    const absent = attendance.filter((item) => item.status === "ABSENT").length;
    const late = attendance.filter((item) => item.status === "LATE").length;
    const excused = attendance.filter((item) => item.status === "EXCUSED").length;

    const attendancePercentage = attendance.length > 0
      ? Math.round(((present + late) / attendance.length) * 10000) / 100
      : 0;

    return NextResponse.json({
      success: true,
      count: attendance.length,
      summary: {
        total: attendance.length,
        present,
        absent,
        late,
        excused,
        attendancePercentage,
      },
      attendance,
    });
  } catch (error) {
    console.error("STUDENT ATTENDANCE GET FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load your attendance." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("STUDENT ATTENDANCE DB CLOSE FAILED:", error);
    });
  }
}
