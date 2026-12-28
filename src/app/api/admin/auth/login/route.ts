import { NextResponse } from "next/server";
import { createDb } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
} from "@/lib/admin-session";

export async function POST(request: Request) {
  const db = createDb();

  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    if (typeof body !== "object" || body === null) {
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;
    const identifier =
      typeof data.identifier === "string"
        ? data.identifier.trim().toLowerCase()
        : "";
    const password =
      typeof data.password === "string" ? data.password : "";

    if (!identifier || !password) {
      return NextResponse.json(
        {
          success: false,
          error: "Email or phone and password are required.",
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
      await db.orm.public.User.where({ phone: identifier }).first();

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Invalid credentials." },
        { status: 401 }
      );
    }

    const record = user as {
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
      record.passwordHash
    );

    if (!passwordValid || record.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "Invalid credentials." },
        { status: 401 }
      );
    }

    if (record.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "This admin account is suspended." },
        { status: 403 }
      );
    }

    const token = createAdminSessionToken(record.id, record.sessionVersion);
    const response = NextResponse.json({
      success: true,
      message: "Admin login successful.",
      user: {
        id: record.id,
        name: record.name,
        email: record.email,
        role: "ADMIN",
      },
    });

    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("ADMIN LOGIN FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Admin login failed. Please try again." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN LOGIN DB CLOSE FAILED:", error);
    });
  }
}
