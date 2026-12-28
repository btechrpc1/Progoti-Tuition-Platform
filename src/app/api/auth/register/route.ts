import { NextResponse } from "next/server";
import { createDb } from "@/lib/db";
import { hashPassword } from "@/lib/password";

const ALLOWED_ROLES = ["TUTOR", "STUDENT", "PARENT"] as const;

type RegisterRole = (typeof ALLOWED_ROLES)[number];

function isRegisterRole(value: unknown): value is RegisterRole {
  return (
    typeof value === "string" &&
    ALLOWED_ROLES.includes(value as RegisterRole)
  );
}

export async function POST(request: Request) {
  const db = createDb();

  try {
    let body: Record<string, unknown>;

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

      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    const role = body.role;

    if (!name || name.length < 2) {
      return NextResponse.json(
        {
          success: false,
          error: "Name must contain at least 2 characters.",
        },
        { status: 400 }
      );
    }

    if (!email || !email.includes("@") || email.length > 254) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid email address is required.",
        },
        { status: 400 }
      );
    }

    if (!phone) {
      return NextResponse.json(
        {
          success: false,
          error: "Phone number is required.",
        },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must contain at least 8 characters.",
        },
        { status: 400 }
      );
    }

    if (!isRegisterRole(role)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid account role.",
        },
        { status: 400 }
      );
    }

    await db.connect();

    const existingEmail = await db.orm.public.User
      .where({ email })
      .first();

    if (existingEmail) {
      return NextResponse.json(
        {
          success: false,
          error: "An account with this email already exists.",
        },
        { status: 409 }
      );
    }

    const existingPhone = await db.orm.public.User
      .where({ phone })
      .first();

    if (existingPhone) {
      return NextResponse.json(
        {
          success: false,
          error: "An account with this phone number already exists.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await db.transaction(async (tx) => {
      const createdUser = await tx.orm.public.User.create({
        name,
        email,
        phone,
        passwordHash,
        role,
      });

      if (role === "TUTOR") {
        await tx.orm.public.TutorProfile.create({
          userId: createdUser.id,
        });
      } else if (role === "STUDENT") {
        await tx.orm.public.StudentProfile.create({
          userId: createdUser.id,
        });
      } else if (role === "PARENT") {
        await tx.orm.public.ParentProfile.create({
          userId: createdUser.id,
        });
      }

      return createdUser;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully.",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("REGISTER API FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Registration failed. Please try again.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("REGISTER DB CLOSE FAILED:", closeError);
    });
  }
}
