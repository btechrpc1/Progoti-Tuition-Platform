import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import { Temporal } from "@js-temporal/polyfill";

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
      { success: false, error: "Only tutors can access attendance." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const batchId = url.searchParams.get("batchId")?.trim() ?? "";
  const date = url.searchParams.get("date")?.trim() ?? "";

  if (date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

    if (!match) {
      return NextResponse.json(
        { success: false, error: "Invalid attendance date. Use YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));

    if (
      calendarDate.getUTCFullYear() !== year ||
      calendarDate.getUTCMonth() !== month - 1 ||
      calendarDate.getUTCDate() !== day
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid attendance date." },
        { status: 400 }
      );
    }
  }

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

    let attendanceRecords;

    if (date) {
      let dayStart: Temporal.Instant;

      try {
        dayStart = Temporal.Instant.from(`${date}T00:00:00Z`);
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid attendance date.",
          },
          { status: 400 }
        );
      }

      const dayEnd = dayStart.add({ hours: 24 });

      attendanceRecords = await db.orm.public.Attendance
        .where({ batchId })
        .where((attendance) =>
          attendance.attendanceDate.gte(dayStart)
        )
        .where((attendance) =>
          attendance.attendanceDate.lt(dayEnd)
        )
        .all();
    } else {
      attendanceRecords = await db.orm.public.Attendance
        .where({ batchId })
        .all();
    }

    const batchStudents = await db.orm.public.BatchStudent
      .where({ batchId })
      .all();

    const membershipByStudentId = new Map(
      batchStudents.map((membership) => [
        membership.studentId,
        membership.status === "ACTIVE" ? "ACTIVE" : "INACTIVE",
      ]),
    );

    const activeStudentIds = new Set(
      batchStudents
        .filter((membership) => membership.status === "ACTIVE")
        .map((membership) => membership.studentId),
    );

    const studentIds = [
      ...new Set(attendanceRecords.map((record) => record.studentId)),
    ];

    const students = studentIds.length > 0
      ? await db.orm.public.User
          .where((student) => student.id.in(studentIds))
          .where({ role: "STUDENT" })
          .select("id", "name", "email")
          .all()
      : [];

    const studentsById = new Map(
      students.map((student) => [student.id, student]),
    );

    const attendance = [];

    for (const record of attendanceRecords) {
      const student = studentsById.get(record.studentId);

      if (!student) {
        continue;
      }

      attendance.push({
        id: record.id,
        studentId: record.studentId,
        studentName: student.name,
        studentEmail: student.email,
        membershipStatus: membershipByStudentId.get(record.studentId) ?? "REMOVED",
        attendanceDate: record.attendanceDate,
        status: record.status,
        note: record.note,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      });
    }

    const activeAttendance = attendance.filter(
      (item) => activeStudentIds.has(item.studentId),
    );
    const totalStudents = activeStudentIds.size;
    const marked = activeAttendance.length;
    const isDateFiltered = Boolean(date);
    const unmarked = isDateFiltered
      ? Math.max(totalStudents - marked, 0)
      : 0;

    const summary = {
      total: marked,
      totalStudents,
      marked,
      unmarked,
      present: activeAttendance.filter((item) => item.status === "PRESENT").length,
      absent: activeAttendance.filter((item) => item.status === "ABSENT").length,
      late: activeAttendance.filter((item) => item.status === "LATE").length,
      excused: activeAttendance.filter((item) => item.status === "EXCUSED").length,
    };

    const completionPercentage =
      isDateFiltered && totalStudents > 0
        ? Number(((Math.min(marked, totalStudents) / totalStudents) * 100).toFixed(2))
        : 0;

    const attendancePercentage =
      marked > 0
        ? Number(
            (((summary.present + summary.late) / marked) * 100).toFixed(2)
          )
        : 0;

    return NextResponse.json({
      success: true,
      batch: {
        id: batch.id,
        name: batch.name,
        status: batch.status,
      },
      count: attendance.length,
      summary: {
        ...summary,
        completionPercentage,
        attendancePercentage,
      },
      attendance,
    });
  } catch (error) {
    console.error("ATTENDANCE GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load attendance.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("ATTENDANCE GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can mark attendance." },
      { status: 403 }
    );
  }

  let body: {
    batchId?: unknown;
    studentId?: unknown;
    attendanceDate?: unknown;
    status?: unknown;
    note?: unknown;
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

  const batchId = String(body.batchId ?? "").trim();
  const studentId = String(body.studentId ?? "").trim();
  const attendanceDate = String(body.attendanceDate ?? "").trim();
  const status = String(body.status ?? "PRESENT").trim().toUpperCase();
  if (
    body.note !== null &&
    body.note !== undefined &&
    (typeof body.note !== "string" || body.note.length > 250)
  ) {
    return NextResponse.json(
      { success: false, error: "Attendance note must be 250 characters or fewer." },
      { status: 400 }
    );
  }

  const note =
    typeof body.note === "string"
      ? body.note.trim() || null
      : null;

  if (!batchId || !studentId || !attendanceDate) {
    return NextResponse.json(
      {
        success: false,
        error: "Batch id, student id and attendance date are required.",
      },
      { status: 400 }
    );
  }

  const allowedStatuses = [
    "PRESENT",
    "ABSENT",
    "LATE",
    "EXCUSED",
  ];

  if (!allowedStatuses.includes(status)) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid attendance status.",
      },
      { status: 400 }
    );
  }

  let parsedDate: Temporal.Instant;

  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)) {
      throw new Error("Attendance date must use YYYY-MM-DD.");
    }

    const calendarDate = Temporal.PlainDate.from(attendanceDate);
    parsedDate = Temporal.Instant.from(
      `${calendarDate.toString()}T00:00:00Z`
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid attendance date.",
      },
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

    if (batch.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "Attendance cannot be marked for an archived batch." },
        { status: 409 }
      );
    }

    const student = await db.orm.public.User
      .where({
        id: studentId,
        role: "STUDENT",
      })
      .first();

    if (!student) {
      return NextResponse.json(
        { success: false, error: "Student not found." },
        { status: 404 }
      );
    }

    const batchStudent = await db.orm.public.BatchStudent
      .where({
        batchId,
        studentId,
        status: "ACTIVE",
      })
      .first();

    if (!batchStudent) {
      return NextResponse.json(
        {
          success: false,
          error: "Student is not in this batch.",
        },
        { status: 403 }
      );
    }

    const existing = await db.orm.public.Attendance
      .where({
        batchId,
        studentId,
        attendanceDate: parsedDate,
      })
      .first();

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: "Attendance already exists for this student and date.",
          attendance: existing,
        },
        { status: 409 }
      );
    }

    const attendance = await db.orm.public.Attendance.create({
      batchId,
      studentId,
      attendanceDate: parsedDate,
      status,
      note,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Attendance marked successfully.",
        attendance,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const errorCode =
      error !== null &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : undefined;

    if (errorCode === "P2002") {
      return NextResponse.json(
        {
          success: false,
          error: "Attendance already exists for this student and date.",
        },
        { status: 409 }
      );
    }

    console.error("ATTENDANCE POST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to mark attendance.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("ATTENDANCE POST DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can update attendance." },
      { status: 403 }
    );
  }

  let body: {
    id?: unknown;
    status?: unknown;
    note?: unknown;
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
  const status = String(body.status ?? "").trim().toUpperCase();
  const noteProvided = Object.prototype.hasOwnProperty.call(body, "note");
  if (
    body.note !== null &&
    body.note !== undefined &&
    (typeof body.note !== "string" || body.note.length > 250)
  ) {
    return NextResponse.json(
      { success: false, error: "Attendance note must be 250 characters or fewer." },
      { status: 400 }
    );
  }

  const note =
    typeof body.note === "string"
      ? body.note.trim() || null
      : null;

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Attendance id is required." },
      { status: 400 }
    );
  }

  const allowedStatuses = [
    "PRESENT",
    "ABSENT",
    "LATE",
    "EXCUSED",
  ];

  if (!allowedStatuses.includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid attendance status." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const attendance = await db.orm.public.Attendance
      .where({ id })
      .first();

    if (!attendance) {
      return NextResponse.json(
        { success: false, error: "Attendance not found." },
        { status: 404 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({
        id: attendance.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Attendance not found." },
        { status: 404 }
      );
    }

    if (batch.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          error: "Attendance records in archived batches are read-only.",
        },
        { status: 403 }
      );
    }

    const activeMembership = await db.orm.public.BatchStudent
      .where({
        batchId: attendance.batchId,
        studentId: attendance.studentId,
        status: "ACTIVE",
      })
      .first();

    if (!activeMembership) {
      return NextResponse.json(
        {
          success: false,
          error: "Attendance history for inactive or removed students is read-only.",
        },
        { status: 403 }
      );
    }

    const updatedAttendance = await db.orm.public.Attendance
      .where({ id })
      .update({
        status,
        ...(noteProvided ? { note } : {}),
        updatedAt: Temporal.Now.instant(),
      });

    return NextResponse.json({
      success: true,
      message: "Attendance updated successfully.",
      attendance: updatedAttendance,
    });
  } catch (error) {
    console.error("ATTENDANCE PATCH FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to update attendance.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("ATTENDANCE PATCH DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can delete attendance." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Attendance id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const attendance = await db.orm.public.Attendance
      .where({ id })
      .first();

    if (!attendance) {
      return NextResponse.json(
        { success: false, error: "Attendance not found." },
        { status: 404 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({
        id: attendance.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Attendance not found." },
        { status: 404 }
      );
    }

    if (batch.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          error: "Attendance records in archived batches are read-only.",
        },
        { status: 403 }
      );
    }

    const activeMembership = await db.orm.public.BatchStudent
      .where({
        batchId: attendance.batchId,
        studentId: attendance.studentId,
        status: "ACTIVE",
      })
      .first();

    if (!activeMembership) {
      return NextResponse.json(
        {
          success: false,
          error: "Attendance history for inactive or removed students cannot be deleted.",
        },
        { status: 403 }
      );
    }

    await db.orm.public.Attendance
      .where({ id })
      .delete();

    return NextResponse.json({
      success: true,
      message: "Attendance deleted successfully.",
      attendanceId: id,
    });
  } catch (error) {
    console.error("ATTENDANCE DELETE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to delete attendance.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("ATTENDANCE DELETE DB CLOSE FAILED:", closeError);
    });
  }
}
