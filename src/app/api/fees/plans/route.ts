import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDb } from "@/lib/db";
import { Temporal } from "@js-temporal/polyfill";

const allowedBillingCycles = [
  "MONTHLY",
  "QUARTERLY",
  "HALF_YEARLY",
  "YEARLY",
  "ONE_TIME",
];

const allowedStatuses = ["ACTIVE", "PAUSED", "CANCELLED"];

const optionalText = (value: unknown) => {
  const text = String(value ?? "").trim();
  return text || null;
};

const parseMoney = (value: unknown) => {
  const amount = Number(value);

  if (!Number.isInteger(amount) || amount < 0) {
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
    // HTML date inputs submit YYYY-MM-DD; interpret these as UTC midnight.
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      return Temporal.Instant.from(`${text}T00:00:00Z`);
    }

    return Temporal.Instant.from(text);
  } catch {
    return null;
  }
};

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
      { success: false, error: "Only tutors can access fee plans." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const batchId = url.searchParams.get("batchId")?.trim() ?? "";
  const studentId = url.searchParams.get("studentId")?.trim() ?? "";
  const status = url.searchParams.get("status")?.trim().toUpperCase() ?? "";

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

    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid fee plan status." },
        { status: 400 }
      );
    }

    const filters: Record<string, string> = {};

    if (batchId) {
      filters.batchId = batchId;
    }

    if (studentId) {
      filters.studentId = studentId;
    }

    if (status) {
      filters.status = status;
    }

    const plans = await db.orm.public.FeePlan
      .where(filters)
      .all();

    const batchIds = [...new Set(plans.map((plan) => plan.batchId))];
    const studentIds = [...new Set(plans.map((plan) => plan.studentId))];

    const [batches, students] = batchIds.length > 0 && studentIds.length > 0
      ? await Promise.all([
          db.orm.public.Batch
            .where((batch) => batch.id.in(batchIds))
            .where({ tutorId: user.id })
            .all(),
          db.orm.public.User
            .where((student) => student.id.in(studentIds))
            .where({ role: "STUDENT" })
            .all(),
        ])
      : [[], []];

    const batchesById = new Map(batches.map((batch) => [batch.id, batch]));
    const studentsById = new Map(students.map((student) => [student.id, student]));

    const accessiblePlans = plans.flatMap((plan) => {
      const batch = batchesById.get(plan.batchId);
      const student = studentsById.get(plan.studentId);

      if (!batch || !student) return [];

      return [{
        ...plan,
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
        },
        batch: {
          id: batch.id,
          name: batch.name,
          subject: batch.subject,
        },
      }];
    });

    return NextResponse.json({
      success: true,
      count: accessiblePlans.length,
      plans: accessiblePlans,
    });
  } catch (error) {
    console.error("FEE PLANS GET FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load fee plans.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PLANS GET DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can create fee plans." },
      { status: 403 }
    );
  }

  let body: {
    studentId?: unknown;
    batchId?: unknown;
    title?: unknown;
    amount?: unknown;
    billingCycle?: unknown;
    dueDay?: unknown;
    discount?: unknown;
    status?: unknown;
    startDate?: unknown;
    endDate?: unknown;
    note?: unknown;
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
  const batchId = String(body.batchId ?? "").trim();
  const title = String(body.title ?? "").trim();
  const billingCycle = String(
    body.billingCycle ?? "MONTHLY"
  ).trim().toUpperCase();
  const status = String(body.status ?? "ACTIVE").trim().toUpperCase();

  if (!studentId || !batchId || !title || !body.startDate) {
    return NextResponse.json(
      {
        success: false,
        error: "Student id, batch id, title and start date are required.",
      },
      { status: 400 }
    );
  }

  if (title.length > 160) {
    return NextResponse.json(
      { success: false, error: "Fee plan title is too long." },
      { status: 400 }
    );
  }

  const amount = parseMoney(body.amount);
  const discount = parseMoney(body.discount ?? 0);

  if (amount === null || amount <= 0) {
    return NextResponse.json(
      { success: false, error: "Fee amount must be a positive integer." },
      { status: 400 }
    );
  }

  if (discount === null || discount > amount) {
    return NextResponse.json(
      {
        success: false,
        error: "Discount must be a valid amount and cannot exceed the fee.",
      },
      { status: 400 }
    );
  }

  if (!allowedBillingCycles.includes(billingCycle)) {
    return NextResponse.json(
      { success: false, error: "Invalid billing cycle." },
      { status: 400 }
    );
  }

  if (!allowedStatuses.includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid fee plan status." },
      { status: 400 }
    );
  }

  let dueDay: number | null = null;

  if (
    body.dueDay !== undefined &&
    body.dueDay !== null &&
    String(body.dueDay).trim() !== ""
  ) {
    const parsedDueDay = Number(body.dueDay);

    if (
      !Number.isInteger(parsedDueDay) ||
      parsedDueDay < 1 ||
      parsedDueDay > 31
    ) {
      return NextResponse.json(
        { success: false, error: "Due day must be between 1 and 31." },
        { status: 400 }
      );
    }

    dueDay = parsedDueDay;
  }

  const startDate = parseDate(body.startDate);

  if (!startDate) {
    return NextResponse.json(
      { success: false, error: "Invalid start date." },
      { status: 400 }
    );
  }

  const endDate = parseDate(body.endDate);

  if (body.endDate && !endDate) {
    return NextResponse.json(
      { success: false, error: "Invalid end date." },
      { status: 400 }
    );
  }

  if (endDate && endDate < startDate) {
    return NextResponse.json(
      { success: false, error: "End date cannot be before start date." },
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

    const plan = await db.orm.public.FeePlan.create({
      studentId,
      batchId,
      title,
      amount,
      billingCycle,
      dueDay,
      discount,
      status,
      startDate,
      endDate,
      note: optionalText(body.note),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Fee plan created successfully.",
        plan,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("FEE PLANS POST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to create fee plan.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PLANS POST DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can update fee plans." },
      { status: 403 }
    );
  }

  let body: {
    id?: unknown;
    title?: unknown;
    amount?: unknown;
    billingCycle?: unknown;
    dueDay?: unknown;
    discount?: unknown;
    status?: unknown;
    startDate?: unknown;
    endDate?: unknown;
    note?: unknown;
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
      { success: false, error: "Fee plan id is required." },
      { status: 400 }
    );
  }

  const title = String(body.title ?? "").trim();
  const billingCycle = String(
    body.billingCycle ?? "MONTHLY"
  ).trim().toUpperCase();
  const status = String(body.status ?? "ACTIVE").trim().toUpperCase();

  if (!title) {
    return NextResponse.json(
      { success: false, error: "Fee plan title is required." },
      { status: 400 }
    );
  }

  if (title.length > 160) {
    return NextResponse.json(
      { success: false, error: "Fee plan title is too long." },
      { status: 400 }
    );
  }

  const amount = parseMoney(body.amount);
  const discount = parseMoney(body.discount ?? 0);

  if (amount === null || amount <= 0) {
    return NextResponse.json(
      { success: false, error: "Fee amount must be a positive integer." },
      { status: 400 }
    );
  }

  if (discount === null || discount > amount) {
    return NextResponse.json(
      {
        success: false,
        error: "Discount must be a valid amount and cannot exceed the fee.",
      },
      { status: 400 }
    );
  }

  if (!allowedBillingCycles.includes(billingCycle)) {
    return NextResponse.json(
      { success: false, error: "Invalid billing cycle." },
      { status: 400 }
    );
  }

  if (!allowedStatuses.includes(status)) {
    return NextResponse.json(
      { success: false, error: "Invalid fee plan status." },
      { status: 400 }
    );
  }

  let dueDay: number | null = null;

  if (
    body.dueDay !== undefined &&
    body.dueDay !== null &&
    String(body.dueDay).trim() !== ""
  ) {
    const parsedDueDay = Number(body.dueDay);

    if (
      !Number.isInteger(parsedDueDay) ||
      parsedDueDay < 1 ||
      parsedDueDay > 31
    ) {
      return NextResponse.json(
        { success: false, error: "Due day must be between 1 and 31." },
        { status: 400 }
      );
    }

    dueDay = parsedDueDay;
  }

  const startDate = parseDate(body.startDate);

  if (!startDate) {
    return NextResponse.json(
      { success: false, error: "Invalid start date." },
      { status: 400 }
    );
  }

  const endDate = parseDate(body.endDate);

  if (body.endDate && !endDate) {
    return NextResponse.json(
      { success: false, error: "Invalid end date." },
      { status: 400 }
    );
  }

  if (endDate && endDate < startDate) {
    return NextResponse.json(
      { success: false, error: "End date cannot be before start date." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.FeePlan
      .where({ id })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Fee plan not found." },
        { status: 404 }
      );
    }

    if (existing.status === "CANCELLED") {
      return NextResponse.json(
        {
          success: false,
          error: "Cancelled fee plans cannot be reactivated or modified.",
        },
        { status: 409 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({
        id: existing.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Fee plan not found." },
        { status: 404 }
      );
    }

    const plan = await db.orm.public.FeePlan
      .where({ id })
      .update({
        title,
        amount,
        billingCycle,
        dueDay,
        discount,
        status,
        startDate,
        endDate,
        note: optionalText(body.note),
        updatedAt: Temporal.Now.instant(),
      });

    return NextResponse.json({
      success: true,
      message: "Fee plan updated successfully.",
      plan,
    });
  } catch (error) {
    console.error("FEE PLANS PATCH FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to update fee plan.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PLANS PATCH DB CLOSE FAILED:", closeError);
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
      { success: false, error: "Only tutors can cancel fee plans." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { success: false, error: "Fee plan id is required." },
      { status: 400 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const existing = await db.orm.public.FeePlan
      .where({ id })
      .first();

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Fee plan not found." },
        { status: 404 }
      );
    }

    const batch = await db.orm.public.Batch
      .where({
        id: existing.batchId,
        tutorId: user.id,
      })
      .first();

    if (!batch) {
      return NextResponse.json(
        { success: false, error: "Fee plan not found." },
        { status: 404 }
      );
    }

    await db.orm.public.FeePlan
      .where({ id })
      .update({
        status: "CANCELLED",
        updatedAt: Temporal.Now.instant(),
      });

    return NextResponse.json({
      success: true,
      message: "Fee plan cancelled successfully. Payment history has been preserved.",
    });
  } catch (error) {
    console.error("FEE PLANS DELETE FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to cancel fee plan.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("FEE PLANS DELETE DB CLOSE FAILED:", closeError);
    });
  }
}
