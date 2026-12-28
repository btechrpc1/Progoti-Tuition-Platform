import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import { Temporal } from "@js-temporal/polyfill";

const allowedMethods = [
  "CASH",
  "UPI",
  "BANK_TRANSFER",
  "CARD",
  "CHEQUE",
  "OTHER",
];

const allowedStatuses = [
  "PAID",
  "PENDING",
  "FAILED",
  "REFUNDED",
];

const optionalText = (value: unknown) => {
  const text = String(value ?? "").trim();
  return text || null;
};

const parseMoney = (value: unknown) => {
  const amount = Number(value);

  if (!Number.isInteger(amount) || amount <= 0) {
    return null;
  }

  return amount;
};

const parseDate = (value: unknown) => {
  const text = String(value ?? "").trim();

  if (!text) {
    return null;
  }

  try {
    return Temporal.Instant.from(text);
  } catch {
    return null;
  }
};

async function getOwnedFeePlan(
  db: ReturnType<typeof createDb>,
  id: string,
  tutorId: string
) {
  const paymentPlan = await db.orm.public.FeePlan
    .where({ id })
    .first();

  if (!paymentPlan) {
    return null;
  }

  const batch = await db.orm.public.Batch
    .where({
      id: paymentPlan.batchId,
      tutorId,
    })
    .first();

  if (!batch) {
    return null;
  }

  return paymentPlan;
}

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
      { success: false, error: "Only tutors can access fee payments." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const feePlanId = url.searchParams.get("feePlanId")?.trim() ?? "";
  const batchId = url.searchParams.get("batchId")?.trim() ?? "";
  const studentId = url.searchParams.get("studentId")?.trim() ?? "";
  const status = url.searchParams.get("status")?.trim().toUpperCase() ?? "";

  if (status && !allowedStatuses.includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid payment status." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    if (batchId) {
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
    }

    if (feePlanId) {
      const plan = await getOwnedFeePlan(db, feePlanId, user.id);

      if (!plan) {
        return NextResponse.json(
          { success: false, error: "Fee plan not found." },
          { status: 404 }
        );
      }

      if (batchId && plan.batchId !== batchId) {
        return NextResponse.json(
          { success: false, error: "Fee plan does not belong to this batch." },
          { status: 400 }
        );
      }
    }

    if (studentId) {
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
    }

    const filters: Record<string, string> = {};

    if (feePlanId) filters.feePlanId = feePlanId;
    if (studentId) filters.studentId = studentId;
    if (status) filters.status = status;

    const payments = await db.orm.public.FeePayment
      .where(filters)
      .all();

    const feePlanIds = [
      ...new Set(payments.map((payment) => String(payment.feePlanId))),
    ];
    const paymentStudentIds = [
      ...new Set(payments.map((payment) => payment.studentId)),
    ];

    const plans = feePlanIds.length > 0
      ? await db.orm.public.FeePlan
          .where((plan) => plan.id.in(feePlanIds))
          .all()
      : [];

    const batchIds = [...new Set(plans.map((plan) => plan.batchId))];

    const batches = batchIds.length > 0
      ? await db.orm.public.Batch
          .where((batch) => batch.id.in(batchIds))
          .where({ tutorId: user.id })
          .all()
      : [];

    const students = paymentStudentIds.length > 0
      ? await db.orm.public.User
          .where((student) => student.id.in(paymentStudentIds))
          .where({ role: "STUDENT" })
          .all()
      : [];

    const plansById = new Map(plans.map((plan) => [plan.id, plan]));
    const ownedBatchIds = new Set(batches.map((batch) => batch.id));
    const studentsById = new Map(students.map((student) => [student.id, student]));

    const accessiblePayments = payments.flatMap((payment) => {
      const plan = plansById.get(String(payment.feePlanId));
      const student = studentsById.get(payment.studentId);

      if (!plan || !ownedBatchIds.has(plan.batchId) || !student) {
        return [];
      }

      if (batchId && String(plan.batchId) !== batchId) {
        return [];
      }

      return [{
        ...payment,
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
        },
        feePlan: {
          id: plan.id,
          title: plan.title,
          amount: plan.amount,
          discount: plan.discount,
          billingCycle: plan.billingCycle,
          status: plan.status,
        },
      }];
    });

    return NextResponse.json({
      success: true,
      count: accessiblePayments.length,
      payments: accessiblePayments,
    });
  } catch (error) {
    console.error("FEE PAYMENTS GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load fee payments.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PAYMENTS GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can record fee payments." },
      { status: 403 }
    );
  }

  let body: {
    studentId?: unknown;
    feePlanId?: unknown;
    amount?: unknown;
    paymentDate?: unknown;
    paymentMethod?: unknown;
    reference?: unknown;
    note?: unknown;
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

  const studentId = String(body.studentId ?? "").trim();
  const feePlanId = String(body.feePlanId ?? "").trim();
  const paymentMethod = String(
    body.paymentMethod ?? "CASH"
  ).trim().toUpperCase();
  const status = "PENDING";

  if (!studentId || !feePlanId || !body.paymentDate) {
    return NextResponse.json(
      {
        success: false,
        error: "Student id, fee plan id and payment date are required.",
      },
      { status: 400 }
    );
  }

  const amount = parseMoney(body.amount);

  if (amount === null) {
    return NextResponse.json(
      { success: false, error: "Payment amount must be a positive integer." },
      { status: 400 }
    );
  }

  if (!allowedMethods.includes(paymentMethod)) {
    return NextResponse.json(
      { success: false, error: "Invalid payment method." },
      { status: 400 }
    );
  }

  if (!allowedStatuses.includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid payment status." },
      { status: 400 }
    );
  }

  const paymentDate = parseDate(body.paymentDate);

  if (!paymentDate) {
    return NextResponse.json(
      { success: false, error: "Invalid payment date." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const plan = await getOwnedFeePlan(
      db,
      feePlanId,
      user.id
    );

    if (!plan) {
      return NextResponse.json(
        { success: false, error: "Fee plan not found." },
        { status: 404 }
      );
    }

    if (plan.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          error: "Cannot record payment for a paused or cancelled fee plan.",
        },
        { status: 409 }
      );
    }

    if (plan.studentId !== studentId) {
      return NextResponse.json(
        {
          success: false,
          error: "Payment student does not match the fee plan.",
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

    const payment = await db.orm.public.FeePayment.create({
      studentId,
      feePlanId,
      amount,
      paymentDate,
      paymentMethod,
      reference: optionalText(body.reference),
      note: optionalText(body.note),
      status,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Fee payment recorded successfully.",
        payment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("FEE PAYMENTS POST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to record fee payment.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PAYMENTS POST DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can update fee payments." },
      { status: 403 }
    );
  }

  let body: {
    id?: unknown;
    amount?: unknown;
    paymentDate?: unknown;
    paymentMethod?: unknown;
    reference?: unknown;
    note?: unknown;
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
      { success: false, error: "Payment id is required." },
      { status: 400 }
    );
  }

  const amount = parseMoney(body.amount);
  const paymentMethod = String(
    body.paymentMethod ?? "CASH"
  ).trim().toUpperCase();
  const requestedStatus = body.status == null
    ? null
    : String(body.status).trim().toUpperCase();
  const paymentDate = parseDate(body.paymentDate);

  if (amount === null) {
    return NextResponse.json(
      { success: false, error: "Payment amount must be a positive integer." },
      { status: 400 }
    );
  }

  if (!paymentDate) {
    return NextResponse.json(
      { success: false, error: "Invalid payment date." },
      { status: 400 }
    );
  }

  if (!allowedMethods.includes(paymentMethod)) {
    return NextResponse.json(
      { success: false, error: "Invalid payment method." },
      { status: 400 }
    );
  }

  if (requestedStatus && requestedStatus !== "PENDING") {
    return NextResponse.json(
      {
        success: false,
        error: "Payment status cannot be changed through the ordinary edit endpoint.",
      },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.FeePayment
      .where({ id })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Fee payment not found." },
        { status: 404 }
      );
    }

    const plan = await getOwnedFeePlan(
      db,
      String(existing.feePlanId),
      user.id
    );

    if (!plan) {
      return NextResponse.json(
        { success: false, error: "Fee payment not found." },
        { status: 404 }
      );
    }

    if (plan.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          error: "Payments linked to paused or cancelled fee plans cannot be edited.",
        },
        { status: 409 }
      );
    }

    if (existing.status !== "PENDING") {
      return NextResponse.json(
        {
          success: false,
          error: "Only pending payments can be edited. Confirmed or finalized payments cannot be changed here.",
        },
        { status: 409 }
      );
    }

    const updated = await db.orm.public.FeePayment
      .where({ id, status: "PENDING" })
      .update({
        amount,
        paymentDate,
        paymentMethod,
        reference: Object.prototype.hasOwnProperty.call(body, "reference")
          ? optionalText(body.reference)
          : existing.reference,
        note: Object.prototype.hasOwnProperty.call(body, "note")
          ? optionalText(body.note)
          : existing.note,
        updatedAt: Temporal.Now.instant(),
      });

    const updatedRows = Array.isArray(updated)
      ? updated
      : updated
        ? [updated]
        : [];

    if (updatedRows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Payment was already changed. Refresh and check its status.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Fee payment updated successfully.",
      payment: updatedRows[0],
    });
  } catch (error) {
    console.error("FEE PAYMENTS PATCH FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to update fee payment.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PAYMENTS PATCH DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can delete fee payments." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Payment id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.FeePayment
      .where({ id })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Fee payment not found." },
        { status: 404 }
      );
    }

    const plan = await getOwnedFeePlan(
      db,
      String(existing.feePlanId),
      user.id
    );

    if (!plan) {
      return NextResponse.json(
        { success: false, error: "Fee payment not found." },
        { status: 404 }
      );
    }

    if (existing.status !== "PENDING") {
      return NextResponse.json(
        {
          success: false,
          error: "Only pending payments can be deleted. Confirmed or finalized payment records must be preserved.",
        },
        { status: 409 }
      );
    }

    const deleted = await db.orm.public.FeePayment
      .where({ id, status: "PENDING" })
      .delete();

    const deletedRows = Array.isArray(deleted)
      ? deleted
      : deleted
        ? [deleted]
        : [];

    if (deletedRows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Payment was already changed. Refresh and check its status.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Pending fee payment deleted successfully.",
    });
  } catch (error) {
    console.error("FEE PAYMENTS DELETE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to delete fee payment.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PAYMENTS DELETE DB CLOSE FAILED:", closeError);
    });
  }
}
