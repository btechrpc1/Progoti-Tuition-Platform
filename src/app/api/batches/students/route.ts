import { NextResponse } from "next/server";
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
      { success: false, error: "Only tutors can access batch students." },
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

    const batchStudents = await db.orm.public.BatchStudent
      .where({ batchId })
      .all();

    const studentIds = [...new Set(batchStudents.map((item) => item.studentId))];

    const [allStudents, profiles] = studentIds.length > 0
      ? await Promise.all([
          db.orm.public.User
            .where((student) => student.id.in(studentIds))
            .all(),
          db.orm.public.StudentProfile
            .where((profile) => profile.userId.in(studentIds))
            .all(),
        ])
      : [[], []];

    const studentsById = new Map(
      allStudents
        .filter((student) => student.role === "STUDENT")
        .map((student) => [student.id, student]),
    );

    const profilesByUserId = new Map(
      profiles.map((profile) => [profile.userId, profile]),
    );

    const students = batchStudents.flatMap((batchStudent) => {
      const student = studentsById.get(batchStudent.studentId);

      if (!student) {
        return [];
      }

      const profile = profilesByUserId.get(student.id);

      return [{
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        status: batchStudent.status,
        joinedAt: batchStudent.joinedAt,
        profile: profile
          ? {
              id: profile.id,
              className: profile.className,
              school: profile.school,
            }
          : null,
      }];
    });

    return NextResponse.json({
      success: true,
      batch: {
        id: batch.id,
        name: batch.name,
        status: batch.status,
      },
      count: students.length,
      students,
    });
  } catch (error) {
    console.error("BATCH STUDENTS GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load batch students.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCH STUDENTS GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can add batch students." },
      { status: 403 }
    );
  }

  let body: {
    batchId?: unknown;
    studentId?: unknown;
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

  if (!batchId || !studentId) {
    return NextResponse.json(
      {
        success: false,
        error: "Batch id and student id are required.",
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

    if (batch.status === "ARCHIVED") {
      return NextResponse.json(
        {
          success: false,
          error: "Archived batches cannot accept students.",
        },
        { status: 400 }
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

    const existing = await db.orm.public.BatchStudent
      .where({
        batchId,
        studentId,
      })
      .first();

    if (existing) {
      if (existing.status === "ACTIVE") {
        return NextResponse.json(
          {
            success: false,
            error: "Student is already in this batch.",
            batchStudent: existing,
          },
          { status: 409 }
        );
      }

      if (existing.status !== "INACTIVE") {
        return NextResponse.json(
          {
            success: false,
            error: "This enrollment has an unsupported status.",
          },
          { status: 409 }
        );
      }

      await db.orm.public.BatchStudent
        .where({ id: existing.id })
        .update({ status: "ACTIVE" });

      const reactivated = await db.orm.public.BatchStudent
        .where({ id: existing.id })
        .first();

      return NextResponse.json(
        {
          success: true,
          message: "Student reactivated in batch successfully.",
          batchStudent: reactivated,
        },
        { status: 200 }
      );
    }

    const batchStudent = await db.orm.public.BatchStudent.create({
      batchId,
      studentId,
      status: "ACTIVE",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Student added to batch successfully.",
        batchStudent,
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
          error: "Student is already in this batch.",
        },
        { status: 409 }
      );
    }

    console.error("BATCH STUDENTS POST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to add student to batch.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCH STUDENTS POST DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can remove batch students." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const batchId = url.searchParams.get("batchId")?.trim() ?? "";
  const studentId = url.searchParams.get("studentId")?.trim() ?? "";

  if (!batchId || !studentId) {
    return NextResponse.json(
      {
        success: false,
        error: "Batch id and student id are required.",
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

    const existing = await db.orm.public.BatchStudent
      .where({
        batchId,
        studentId,
      })
      .first();

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          error: "Student is not in this batch.",
        },
        { status: 404 }
      );
    }

    if (existing.status === "INACTIVE") {
      return NextResponse.json({
        success: true,
        message: "Student is already inactive in this batch.",
      });
    }

    await db.orm.public.BatchStudent
      .where({ id: existing.id })
      .update({ status: "INACTIVE" });

    return NextResponse.json({
      success: true,
      message: "Student removed from batch. Enrollment history has been preserved.",
    });
  } catch (error) {
    console.error("BATCH STUDENTS DELETE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to remove student from batch.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("BATCH STUDENTS DELETE DB CLOSE FAILED:", closeError);
    });
  }
}
