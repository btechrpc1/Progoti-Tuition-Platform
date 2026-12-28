import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";

function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

type RouteContext = {
  params: Promise<{ requestId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getCurrentUser();

  if (!user) return fail("Unauthorized.", 401);
  if (user.role !== "TUTOR" && user.role !== "STUDENT") {
    return fail("Only tutors and students can manage requests.", 403);
  }

  const { requestId } = await context.params;
  if (!requestId?.trim()) return fail("Request ID is required.", 400);

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object" || !("action" in body)) {
    return fail("Action is required.", 400);
  }

  const action = body.action;
  if (
    action !== "ACCEPT" &&
    action !== "REJECT" &&
    action !== "CANCEL"
  ) {
    return fail("Action must be ACCEPT, REJECT, or CANCEL.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const connectionRequest = await tx.orm.public.TutorStudentRequest
        .where({ id: requestId })
        .first();

      if (!connectionRequest) {
        throw new Error("REQUEST_NOT_FOUND");
      }

      const isSender = connectionRequest.senderId === user.id;
      const isRecipient = connectionRequest.recipientId === user.id;

      if (!isSender && !isRecipient) {
        throw new Error("REQUEST_FORBIDDEN");
      }

      if (
        (action === "ACCEPT" || action === "REJECT") &&
        !isRecipient
      ) {
        throw new Error("ONLY_RECIPIENT");
      }

      if (action === "CANCEL" && !isSender) {
        throw new Error("ONLY_SENDER");
      }

      if (connectionRequest.status !== "PENDING") {
        throw new Error("REQUEST_NOT_PENDING");
      }

      const newStatus =
        action === "ACCEPT"
          ? "ACCEPTED"
          : action === "REJECT"
            ? "REJECTED"
            : "CANCELLED";

      const updated = await tx.orm.public.TutorStudentRequest
        .where({ id: requestId, status: "PENDING" })
        .select("id")
        .update({
          status: newStatus,
          updatedAt: Temporal.Now.instant(),
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        throw new Error("REQUEST_NOT_PENDING");
      }

      if (action === "ACCEPT") {
        const tutorId =
          connectionRequest.senderId === user.id
            ? user.id
            : connectionRequest.recipientId;
        const studentId =
          connectionRequest.senderId === user.id
            ? connectionRequest.recipientId
            : user.id;

        const existing = await tx.orm.public.TutorStudent
          .where({ tutorId, studentId })
          .first();

        if (existing) {
          throw new Error("ALREADY_CONNECTED");
        }

        await tx.orm.public.TutorStudent.create({
          id: crypto.randomUUID(),
          tutorId,
          studentId,
          status: "ACTIVE",
          joinedAt: Temporal.Now.instant(),
        });

        const reversePending = await tx.orm.public.TutorStudentRequest
          .where({
            senderId: connectionRequest.recipientId,
            recipientId: connectionRequest.senderId,
            status: "PENDING",
          })
          .select("id")
          .all();

        for (const pendingRequest of reversePending) {
          await tx.orm.public.TutorStudentRequest
            .where({ id: pendingRequest.id, status: "PENDING" })
            .update({
              status: "CANCELLED",
              updatedAt: Temporal.Now.instant(),
            });
        }
      }

      return { id: requestId, status: newStatus };
    });

    return NextResponse.json({
      success: true,
      message:
        action === "ACCEPT"
          ? "Request accepted. You are now connected."
          : action === "REJECT"
            ? "Request rejected."
            : "Request cancelled.",
      request: result,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";

    if (code === "REQUEST_NOT_FOUND") return fail("Request not found.", 404);
    if (code === "REQUEST_FORBIDDEN") {
      return fail("You cannot manage this request.", 403);
    }
    if (code === "ONLY_RECIPIENT") {
      return fail("Only the recipient can accept or reject.", 403);
    }
    if (code === "ONLY_SENDER") {
      return fail("Only the sender can cancel the request.", 403);
    }
    if (code === "REQUEST_NOT_PENDING") {
      return fail("This request is no longer pending.", 409);
    }
    if (code === "ALREADY_CONNECTED") {
      return fail("These users are already connected.", 409);
    }

    console.error("CONNECTION REQUEST UPDATE FAILED:", error);
    return fail("Unable to update connection request.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("CONNECTION DB CLOSE FAILED:", error);
    });
  }
}
