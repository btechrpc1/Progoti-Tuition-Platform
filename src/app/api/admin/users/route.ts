import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = ["TUTOR", "STUDENT", "PARENT", "ADMIN"] as const;

export async function GET(request: NextRequest) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 },
    );
  }

  const params = request.nextUrl.searchParams;
  const requestedRole = (params.get("role") || "").trim().toUpperCase();
  const search = (params.get("search") || "").trim().toLowerCase();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize")) || 20));

  if (requestedRole && !ALLOWED_ROLES.includes(requestedRole as typeof ALLOWED_ROLES[number])) {
    return NextResponse.json(
      { success: false, error: "Invalid role filter." },
      { status: 400 },
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const records = await db.orm.public.User.all();

    const filtered = records
      .filter((user) => !requestedRole || user.role === requestedRole)
      .filter((user) => {
        if (!search) return true;
        return [user.name, user.email, user.phone, user.role]
          .some((value) => String(value ?? "").toLowerCase().includes(search));
      })
      .sort((a, b) => {
        const dateA = String(a.createdAt ?? "");
        const dateB = String(b.createdAt ?? "");
        return dateB.localeCompare(dateA);
      });

    const total = filtered.length;
    const users = filtered
      .slice((page - 1) * pageSize, page * pageSize)
      .map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      }));

    return NextResponse.json(
      {
        success: true,
        users,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("ADMIN USERS GET FAILED:", error);
    return NextResponse.json(
      { success: false, error: "Unable to load users." },
      { status: 500 },
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN USERS DB CLOSE FAILED:", error);
    });
  }
}
