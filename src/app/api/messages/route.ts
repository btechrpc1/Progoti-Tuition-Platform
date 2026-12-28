import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

const jsonError = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

async function hasActiveConnection(
  db: ReturnType<typeof createDb>,
  userId: string,
  otherUserId: string,
  role: string
) {
  const connection =
    role === "TUTOR"
      ? await db.orm.public.TutorStudent
          .where({
            tutorId: userId,
            studentId: otherUserId,
            status: "ACTIVE",
          })
          .first()
      : await db.orm.public.TutorStudent
          .where({
            tutorId: otherUserId,
            studentId: userId,
            status: "ACTIVE",
          })
          .first();

  return Boolean(connection);
}

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) return jsonError("Unauthorized.", 401);

  if (!["TUTOR", "STUDENT"].includes(user.role)) {
    return jsonError("Messaging is available to tutors and students only.", 403);
  }

  const url = new URL(request.url);
  const withUserId = url.searchParams.get("withUserId")?.trim() ?? "";
  const db = createDb();

  try {
    await db.connect();

    if (withUserId) {
      if (withUserId === user.id) {
        return jsonError("You cannot message yourself.", 400);
      }

      const otherUser = await db.orm.public.User
        .where({ id: withUserId })
        .first();

      if (
        !otherUser ||
        !["TUTOR", "STUDENT"].includes(String(otherUser.role))
      ) {
        return jsonError("Conversation user not found.", 404);
      }

      if (
        !(await hasActiveConnection(
          db,
          user.id,
          withUserId,
          user.role
        ))
      ) {
        return jsonError("An active tutor-student connection is required.", 403);
      }

      const sent = await db.orm.public.DirectMessage
        .where({ senderId: user.id, recipientId: withUserId })
        .all();

      const received = await db.orm.public.DirectMessage
        .where({ senderId: withUserId, recipientId: user.id })
        .all();

      const messages = [...sent, ...received]
        .sort(
          (a, b) =>
            new Date(String(a.createdAt)).getTime() -
            new Date(String(b.createdAt)).getTime()
        )
        .map((message) => ({
          id: message.id,
          senderId: message.senderId,
          recipientId: message.recipientId,
          body: message.body,
          createdAt: message.createdAt,
          readAt: message.readAt,
        }));

      return NextResponse.json({
        success: true,
        conversationWith: {
          id: otherUser.id,
          name: otherUser.name,
          role: otherUser.role,
        },
        count: messages.length,
        messages,
      });
    }

    const connections =
      user.role === "TUTOR"
        ? await db.orm.public.TutorStudent
            .where({ tutorId: user.id, status: "ACTIVE" })
            .all()
        : await db.orm.public.TutorStudent
            .where({ studentId: user.id, status: "ACTIVE" })
            .all();

    const contacts = [];

    for (const connection of connections) {
      const contactId =
        user.role === "TUTOR"
          ? connection.studentId
          : connection.tutorId;

      const contact = await db.orm.public.User
        .where({ id: contactId })
        .first();

      if (!contact) continue;

      const sent = await db.orm.public.DirectMessage
        .where({ senderId: user.id, recipientId: contactId })
        .all();

      const received = await db.orm.public.DirectMessage
        .where({ senderId: contactId, recipientId: user.id })
        .all();

      const latest = [...sent, ...received].sort(
        (a, b) =>
          new Date(String(b.createdAt)).getTime() -
          new Date(String(a.createdAt)).getTime()
      )[0];

      contacts.push({
        id: contact.id,
        name: contact.name,
        role: contact.role,
        lastMessage: latest
          ? {
              body: latest.body,
              createdAt: latest.createdAt,
              senderId: latest.senderId,
            }
          : null,
      });
    }

    contacts.sort((a, b) => {
      const aTime = a.lastMessage
        ? new Date(String(a.lastMessage.createdAt)).getTime()
        : 0;
      const bTime = b.lastMessage
        ? new Date(String(b.lastMessage.createdAt)).getTime()
        : 0;
      return bTime - aTime;
    });

    return NextResponse.json({
      success: true,
      count: contacts.length,
      contacts,
    });
  } catch (error) {
    console.error("MESSAGES GET FAILED:", error);
    return jsonError("Unable to load messages.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("MESSAGES GET DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) return jsonError("Unauthorized.", 401);

  if (!["TUTOR", "STUDENT"].includes(user.role)) {
    return jsonError("Messaging is available to tutors and students only.", 403);
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (!input || typeof input !== "object") {
    return jsonError("Invalid request body.", 400);
  }

  const data = input as Record<string, unknown>;
  const recipientId =
    typeof data.recipientId === "string" ? data.recipientId.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";

  if (!recipientId) return jsonError("Recipient ID is required.", 400);
  if (recipientId === user.id) {
    return jsonError("You cannot message yourself.", 400);
  }
  if (!body) return jsonError("Message cannot be empty.", 400);
  if (body.length > 2000) {
    return jsonError("Message cannot exceed 2000 characters.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const recipient = await db.orm.public.User
      .where({ id: recipientId })
      .first();

    if (
      !recipient ||
      !["TUTOR", "STUDENT"].includes(String(recipient.role))
    ) {
      return jsonError("Recipient not found.", 404);
    }

    if (
      !(await hasActiveConnection(
        db,
        user.id,
        recipientId,
        user.role
      ))
    ) {
      return jsonError("An active tutor-student connection is required.", 403);
    }

    const message = await db.orm.public.DirectMessage.create({
      senderId: user.id,
      recipientId,
      body,
    });

    return NextResponse.json(
      {
        success: true,
        message: {
          id: message.id,
          senderId: message.senderId,
          recipientId: message.recipientId,
          body: message.body,
          createdAt: message.createdAt,
          readAt: message.readAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("MESSAGES POST FAILED:", error);
    return jsonError("Unable to send message.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("MESSAGES POST DB CLOSE FAILED:", error);
    });
  }
}
