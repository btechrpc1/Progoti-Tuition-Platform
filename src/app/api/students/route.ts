import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { Temporal } from "@js-temporal/polyfill";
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
      { success: false, error: "Only tutors can access their students." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const search = url.searchParams.get("search")?.trim() || "";
  const batchId = url.searchParams.get("batchId")?.trim() || "";

  const db = createDb();

  try {
    await db.connect();

    if (batchId) {
      const ownedBatch = await db.orm.public.Batch
        .where({
          id: batchId,
          tutorId: user.id,
        })
        .first();

      if (!ownedBatch) {
        return NextResponse.json(
          { success: false, error: "Batch not found." },
          { status: 404 }
        );
      }
    }

    if (search) {
      const allStudents = await db.orm.public.User
        .where({ role: "STUDENT" })
        .all();

      const query = search.toLowerCase();

      const matchedStudents = allStudents.filter((student) => {
        const name = String(student.name ?? "").toLowerCase();
        const email = String(student.email ?? "").toLowerCase();
        const phone = String(student.phone ?? "").toLowerCase();
        const userId = String(student.id ?? "").toLowerCase();

        return (
          name.includes(query) ||
          email.includes(query) ||
          phone.includes(query) ||
          userId.includes(query)
        );
      });

      const studentIds = matchedStudents.map((student) => student.id);

      const [
        profiles,
        connections,
        outgoingRequests,
        incomingRequests,
        batchStudents,
      ] = studentIds.length > 0
        ? await Promise.all([
            db.orm.public.StudentProfile
              .where((profile) => profile.userId.in(studentIds))
              .all(),
            db.orm.public.TutorStudent
              .where({ tutorId: user.id })
              .all(),
            db.orm.public.TutorStudentRequest
              .where({
                senderId: user.id,
                status: "PENDING",
              })
              .all(),
            db.orm.public.TutorStudentRequest
              .where({
                recipientId: user.id,
                status: "PENDING",
              })
              .all(),
            batchId
              ? db.orm.public.BatchStudent.where({ batchId, status: "ACTIVE" }).all()
              : Promise.resolve([]),
          ])
        : [[], [], [], [], []];

      const profilesByUserId = new Map(
        profiles.map((profile) => [profile.userId, profile])
      );

      const connectedStudentIds = new Set(
        connections.map((connection) => connection.studentId)
      );

      const outgoingStudentIds = new Set(
        outgoingRequests.map((request) => request.recipientId)
      );

      const incomingStudentIds = new Set(
        incomingRequests.map((request) => request.senderId)
      );

      const enrolledStudentIds = new Set(
        batchStudents.map((enrollment) => enrollment.studentId)
      );

      const students = matchedStudents.map((student) => {
        const alreadyConnected = connectedStudentIds.has(student.id);

        return {
          id: student.id,
          name: student.name,
          email: student.email,
          phone: student.phone,
          profile: profilesByUserId.get(student.id) ?? null,
          alreadyConnected,
          isConnectedToTutor: alreadyConnected,
          requestPending: outgoingStudentIds.has(student.id),
          incomingRequestPending: incomingStudentIds.has(student.id),
          alreadyInBatch: batchId
            ? enrolledStudentIds.has(student.id)
            : false,
        };
      });

      return NextResponse.json({
        success: true,
        count: students.length,
        students,
      });
    }

    const connections = await db.orm.public.TutorStudent
      .where({ tutorId: user.id })
      .all();

    const studentIds = [
      ...new Set(connections.map((connection) => connection.studentId)),
    ];

    const [allStudents, profiles] = studentIds.length > 0
      ? await Promise.all([
          db.orm.public.User
            .where((student) => student.id.in(studentIds))
            .where({ role: "STUDENT" })
            .all(),
          db.orm.public.StudentProfile
            .where((profile) => profile.userId.in(studentIds))
            .all(),
        ])
      : [[], []];

    const studentsById = new Map(
      allStudents.map((student) => [student.id, student])
    );

    const profilesByUserId = new Map(
      profiles.map((profile) => [profile.userId, profile])
    );

    const students = connections.flatMap((connection) => {
      const student = studentsById.get(connection.studentId);

      if (!student) {
        return [];
      }

      return [{
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        profile: profilesByUserId.get(student.id) ?? null,
        status: connection.status,
        joinedAt: connection.joinedAt,
      }];
    });

    return NextResponse.json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    console.error("STUDENTS GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load students.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("STUDENTS GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can send student connection requests." },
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

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;
  const studentId =
    typeof data.studentId === "string" ? data.studentId.trim() : "";

  if (!studentId) {
    return NextResponse.json(
      { success: false, error: "Student ID is required." },
      { status: 400 }
    );
  }

  if (studentId === user.id) {
    return NextResponse.json(
      { success: false, error: "You cannot send a request to yourself." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const student = await db.orm.public.User
      .where({ id: studentId })
      .first();

    if (!student || student.role !== "STUDENT") {
      return NextResponse.json(
        { success: false, error: "Student not found." },
        { status: 404 }
      );
    }

    const existingConnection = await db.orm.public.TutorStudent
      .where({ tutorId: user.id, studentId })
      .first();

    if (existingConnection) {
      return NextResponse.json(
        { success: false, error: "You are already connected to this student." },
        { status: 409 }
      );
    }

    const outgoingPending = await db.orm.public.TutorStudentRequest
      .where({
        senderId: user.id,
        recipientId: studentId,
        status: "PENDING",
      })
      .first();

    const incomingPending = await db.orm.public.TutorStudentRequest
      .where({
        senderId: studentId,
        recipientId: user.id,
        status: "PENDING",
      })
      .first();

    const duplicate = Boolean(outgoingPending || incomingPending);

    if (duplicate) {
      return NextResponse.json(
        { success: false, error: "A pending connection request already exists." },
        { status: 409 }
      );
    }

    const now = Temporal.Now.instant();
    const connectionRequest = await db.orm.public.TutorStudentRequest.create({
      id: crypto.randomUUID(),
      senderId: user.id,
      recipientId: studentId,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Connection request sent.",
        request: { id: connectionRequest.id, status: connectionRequest.status },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("STUDENT CONNECTION REQUEST FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to send connection request." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("STUDENT REQUEST DB CLOSE FAILED:", error);
    });
  }
}
