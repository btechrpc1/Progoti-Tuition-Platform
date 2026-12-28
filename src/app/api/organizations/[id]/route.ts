import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getOrganizationActor } from "@/lib/organization-authorization";
import { canManageOrganization } from "@/lib/organization-branch-permissions";
import { createDb } from "@/lib/db";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function fail(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function GET(_request: Request, { params }: RouteContext) {
  const actor = await getOrganizationActor();

  if (!actor) return fail("Unauthorized.", 401);

  const { id } = await params;

  if (!id?.trim() || id.length > 128) {
    return fail("Invalid organization ID.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const organization = await db.orm.public.Organization
      .where({ id })
      .first();

    if (!organization) {
      return fail("Organization not found.", 404);
    }

    const branches = await db.orm.public.OrganizationBranch
      .where({ organizationId: id })
      .all();

    if (actor.kind === "platform-admin") {
      return NextResponse.json(
        {
          success: true,
          organization: {
            ...organization,
            branches,
          },
        },
        {
          headers: { "Cache-Control": "private, no-store" },
        },
      );
    }

    const membership = await db.orm.public.OrganizationMember
      .where({
        organizationId: id,
        userId: actor.id,
        status: "ACTIVE",
      })
      .first();

    if (!membership) {
      return fail("Organization not found.", 404);
    }

    return NextResponse.json(
      {
        success: true,
        organization: {
          ...organization,
          membership: {
            role: membership.role,
            status: membership.status,
            joinedAt: membership.joinedAt,
          },
          branches,
        },
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ORGANIZATION DETAILS GET FAILED:", error);
    return fail("Unable to load organization details.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ORGANIZATION DETAILS DB CLOSE FAILED:", error);
    });
  }
}


export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const actor = await getOrganizationActor();

  if (!actor) return fail("Unauthorized.", 401);

  const { id } = await params;

  if (!id?.trim() || id.length > 128) {
    return fail("Invalid organization ID.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("Invalid JSON request.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail("A valid organization update object is required.", 400);
  }

  const data = body as Record<string, unknown>;
  const allowedFields = [
    "name",
    "description",
    "email",
    "phone",
    "website",
    "address",
    "city",
    "district",
    "state",
    "postalCode",
  ];

  const unsupportedFields = Object.keys(data).filter(
    (key) => !allowedFields.includes(key),
  );

  if (unsupportedFields.length > 0) {
    return fail(
      `Unsupported fields: ${unsupportedFields.join(", ")}.`,
      400,
    );
  }

  if (Object.keys(data).length === 0) {
    return fail("At least one field is required for update.", 400);
  }

  const updateData: Record<string, unknown> = {};

  if ("name" in data) {
    if (typeof data.name !== "string") {
      return fail("Organization name must be a string.", 400);
    }

    const name = data.name.trim();

    if (name.length < 2 || name.length > 120) {
      return fail(
        "Organization name must be between 2 and 120 characters.",
        400,
      );
    }

    updateData.name = name;
  }

  const optionalFields = {
    description: 2000,
    email: 254,
    phone: 30,
    website: 500,
    address: 500,
    city: 120,
    district: 120,
    state: 120,
    postalCode: 20,
  };

  for (const [key, maxLength] of Object.entries(optionalFields)) {
    if (!(key in data)) continue;

    const rawValue = data[key];

    if (rawValue !== null && typeof rawValue !== "string") {
      return fail(`Invalid ${key} value.`, 400);
    }

    const value =
      typeof rawValue === "string" ? rawValue.trim() : null;

    if (value && value.length > maxLength) {
      return fail(`${key} exceeds the maximum length of ${maxLength}.`, 400);
    }

    updateData[key] = value || null;
  }

  if (
    typeof updateData.email === "string" &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updateData.email)
  ) {
    return fail("Please provide a valid organization email.", 400);
  }

  if (typeof updateData.website === "string") {
    try {
      const website = new URL(updateData.website);

      if (
        !["http:", "https:"].includes(website.protocol) ||
        !website.hostname
      ) {
        return fail("Website must be a valid HTTP or HTTPS URL.", 400);
      }
    } catch {
      return fail("Website must be a valid HTTP or HTTPS URL.", 400);
    }
  }

  const db = createDb();

  try {
    await db.connect();

    const result = await db.transaction(async (tx) => {
      if (actor.kind === "organization-user") {
        const membership = await tx.orm.public.OrganizationMember
          .where({
            organizationId: id,
            userId: actor.id,
            status: "ACTIVE",
          })
          .first();

        if (!membership) {
          return { kind: "not-found" as const };
        }

        if (!canManageOrganization(membership.role)) {
          return { kind: "forbidden" as const };
        }
      }

      const existing = await tx.orm.public.Organization
        .where({ id })
        .first();

      if (!existing) {
        return { kind: "not-found" as const };
      }

      await tx.orm.public.Organization
        .where({ id })
        .update({
          ...updateData,
          updatedAt: Temporal.Now.instant(),
        });

      const updated = await tx.orm.public.Organization
        .where({ id })
        .first();

      if (!updated) {
        return { kind: "update-failed" as const };
      }

      return { kind: "updated" as const, organization: updated };
    });

    if (result.kind === "not-found") {
      return fail("Organization not found.", 404);
    }

    if (result.kind === "forbidden") {
      return fail("Only organization owners and admins can update details.", 403);
    }

    if (result.kind === "update-failed") {
      return fail("Unable to load updated organization.", 500);
    }

    const updated = result.organization;

    return NextResponse.json(
      {
        success: true,
        message: "Organization updated successfully.",
        organization: updated,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ORGANIZATION UPDATE FAILED:", error);
    return fail("Unable to update organization.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ORGANIZATION UPDATE DB CLOSE FAILED:", error);
    });
  }
}
