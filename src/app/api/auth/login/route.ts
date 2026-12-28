import { NextResponse } from "next/server";
import { createDb } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/session";

const ALLOWED_ROLES = ["TUTOR", "STUDENT", "PARENT"] as const;

type LoginRole = (typeof ALLOWED_ROLES)[number];

function isLoginRole(value: unknown): value is LoginRole {
  return (
    typeof value === "string" &&
    ALLOWED_ROLES.includes(value as LoginRole)
  );
}

export async function POST(request: Request) {
  const db = createDb();

  try {
    const body = await request.json();

    const identifier =
      typeof body.identifier === "string"
        ? body.identifier.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!identifier) {
      return NextResponse.json(
        {
          success: false,
          error: "Email or phone is required.",
        },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        {
          success: false,
          error: "Password is required.",
        },
        { status: 400 }
      );
    }

    await db.connect();

    const userByEmail = await db.orm.public.User
      .where({ email: identifier })
      .first();

    const user =
      userByEmail ??
      await db.orm.public.User
        .where({ phone: identifier })
        .first();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email/phone or password.",
        },
        { status: 401 }
      );
    }

    const userRecord = user as {
      id: string;
      name: string;
      email: string;
      phone: string | null;
      passwordHash: string;
      role: string;
      status: string;
      sessionVersion: number;
    };

    const passwordValid = await verifyPassword(
      password,
      userRecord.passwordHash
    );

    if (!passwordValid) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email/phone or password.",
        },
        { status: 401 }
      );
    }

    if (userRecord.status === "DELETED") {
      return NextResponse.json(
        {
          success: false,
          error: "This account has been deleted and can no longer be accessed.",
        },
        { status: 403 }
      );
    }

    if (userRecord.status === "SUSPENDED") {
      return NextResponse.json(
        {
          success: false,
          error: "This account is suspended. Contact support.",
        },
        { status: 403 }
      );
    }

    if (userRecord.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "This account cannot access the platform." },
        { status: 403 }
      );
    }

    if (!isLoginRole(userRecord.role)) {
      return NextResponse.json(
        {
          success: false,
          error: "This account role cannot start a normal session.",
        },
        { status: 403 }
      );
    }

    const sessionToken = createSessionToken(
      userRecord.id,
      userRecord.role as "TUTOR" | "STUDENT" | "PARENT",
      userRecord.sessionVersion
    );

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        phone: userRecord.phone,
        role: userRecord.role,
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("LOGIN API FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Login failed. Please try again.",
      },
      { status: 500 }
    );
  } finally {
    await db.close().catch((closeError) => {
      console.error("LOGIN DB CLOSE FAILED:", closeError);
    });
  }
}
