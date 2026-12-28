import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function GET() {
  const user = await getCurrentUser();

  if (!user) return fail("Unauthorized.", 401);
  if (user.role !== "TUTOR" && user.role !== "STUDENT") {
    return fail("Only tutors and students can access connections.", 403);
  }

  const db = createDb();

  try {
    await db.connect();

    const [incoming, outgoing] = await Promise.all([
      db.orm.public.TutorStudentRequest
        .where({ recipientId: user.id })
        .all(),
      db.orm.public.TutorStudentRequest
        .where({ senderId: user.id })
        .all(),
    ]);

    const requests = await Promise.all(
      [...incoming, ...outgoing].map(async (request) => {
        const otherUserId =
          request.senderId === user.id
            ? request.recipientId
            : request.senderId;

        const otherUser = await db.orm.public.User
          .where({ id: otherUserId })
          .first();

        return {
          id: request.id,
          status: request.status,
          createdAt: request.createdAt,
          updatedAt: request.updatedAt,
          direction:
            request.recipientId === user.id ? "INCOMING" : "OUTGOING",
          otherUser: otherUser
            ? {
                id: otherUser.id,
                name: otherUser.name,
                role: otherUser.role,
              }
            : null,
        };
      }),
    );

    return NextResponse.json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("CONNECTION REQUEST LIST FAILED:", error);
    return fail("Unable to load connection requests.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("CONNECTION DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) return fail("Unauthorized.", 401);
  if (user.role !== "TUTOR" && user.role !== "STUDENT") {
    return fail("Only tutors and students can send requests.", 403);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object") {
    return fail("Invalid request body.", 400);
  }

  const targetUserId =
    "targetUserId" in body && typeof body.targetUserId === "string"
      ? body.targetUserId.trim()
      : "";

  if (!targetUserId) return fail("Target user ID is required.", 400);
  if (targetUserId === user.id) {
    return fail("You cannot send a connection request to yourself.", 400);
  }

  const expectedRole = user.role === "TUTOR" ? "STUDENT" : "TUTOR";
  const tutorId = user.role === "TUTOR" ? user.id : targetUserId;
  const studentId = user.role === "STUDENT" ? user.id : targetUserId;
  const db = createDb();

  try {
    await db.connect();

    const target = await db.orm.public.User
      .where({ id: targetUserId })
      .first();

    if (!target || target.role !== expectedRole) {
      return fail("The requested tutor or student was not found.", 404);
    }

    const existingConnection = await db.orm.public.TutorStudent
      .where({ tutorId, studentId })
      .first();

    if (existingConnection) {
      return fail("You are already connected.", 409);
    }

    const [forward, reverse] = await Promise.all([
      db.orm.public.TutorStudentRequest
        .where({
          senderId: user.id,
          recipientId: targetUserId,
          status: "PENDING",
        })
        .first(),
      db.orm.public.TutorStudentRequest
        .where({
          senderId: targetUserId,
          recipientId: user.id,
          status: "PENDING",
        })
        .first(),
    ]);

    if (forward || reverse) {
      return NextResponse.json(
        {
          success: true,
          message: reverse
            ? "There is already an incoming request. You can respond to it."
            : "A request is already pending.",
          request: forward ?? reverse,
        },
        { status: 200 },
      );
    }

    const now = Temporal.Now.instant();
    const created = await db.orm.public.TutorStudentRequest.create({
      id: crypto.randomUUID(),
      senderId: user.id,
      recipientId: targetUserId,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Connection request sent.",
        request: created,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("CONNECTION REQUEST CREATE FAILED:", error);
    return fail("Unable to send connection request.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("CONNECTION DB CLOSE FAILED:", error);
    });
  }
}
