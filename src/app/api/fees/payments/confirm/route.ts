import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { createDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

class PaymentConfirmationError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PaymentConfirmationError";
    this.status = status;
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
      { success: false, error: "Only tutors can confirm cash payments." },
      { status: 403 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON request." },
      { status: 400 }
    );
  }

  const id =
    typeof body === "object" &&
    body !== null &&
    "id" in body &&
    typeof body.id === "string"
      ? body.id.trim()
      : "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Payment ID is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      const payment = await tx.orm.public.FeePayment
        .where({ id })
        .first();

      if (!payment) {
        throw new PaymentConfirmationError("Fee payment not found.", 404);
      }

      const feePlan = await tx.orm.public.FeePlan
        .where({ id: payment.feePlanId })
        .first();

      if (!feePlan) {
        throw new PaymentConfirmationError("Fee payment not found.", 404);
      }

      const batch = await tx.orm.public.Batch
        .where({
          id: feePlan.batchId,
          tutorId: user.id,
        })
        .first();

      if (!batch) {
        throw new PaymentConfirmationError("Fee payment not found.", 404);
      }

      if (payment.paymentMethod !== "CASH") {
        throw new PaymentConfirmationError(
          "Only cash payments can be confirmed through this endpoint.",
          400
        );
      }

      if (payment.status !== "PENDING") {
        throw new PaymentConfirmationError(
          "This payment is no longer pending confirmation.",
          409
        );
      }

      // Conditional update prevents a second concurrent confirmation.
      const updated = await tx.orm.public.FeePayment
        .where({ id, status: "PENDING" })
        .select("id")
        .update({
          status: "PAID",
          updatedAt: Temporal.Now.instant(),
        });

      const updatedRows = Array.isArray(updated)
        ? updated
        : updated
          ? [updated]
          : [];

      if (updatedRows.length === 0) {
        throw new PaymentConfirmationError(
          "Payment was already changed. Refresh and check its status.",
          409
        );
      }

      // Audit and status change commit or roll back together.
      await tx.orm.public.FeePaymentAudit.create({
        paymentId: payment.id,
        actorId: user.id,
        action: "CONFIRM_CASH",
        previousStatus: "PENDING",
        newStatus: "PAID",
        paymentMethod: "CASH",
        reference: payment.reference ?? null,
        note: "Tutor confirmed receipt of cash payment.",
        createdAt: Temporal.Now.instant(),
      });

      return { id: payment.id, status: "PAID" };
    });

    return NextResponse.json({
      success: true,
      message: "Cash payment confirmed and audit recorded.",
      payment: result,
    });
  } catch (error) {
    if (error instanceof PaymentConfirmationError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }

    console.error("CASH PAYMENT CONFIRMATION FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to confirm cash payment. No confirmation should be assumed.",
      },
      { status: 500 }
    );
  } finally {
    await db.close();
  }
}
