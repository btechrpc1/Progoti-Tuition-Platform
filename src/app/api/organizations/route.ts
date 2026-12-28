import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { createDb } from "@/lib/db";
import { canCreateOrganization } from "@/lib/organization-creation-permissions";
import { getOrganizationActor } from "@/lib/organization-authorization";
import {
  isOrganizationType,
  isValidOrganizationEmail,
  isValidOrganizationWebsite,
  makeOrganizationSlug,
  optionalText,
  type OrganizationType,
} from "@/lib/validation/organization";

function fail(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

function isUniqueConstraintConflict(error: unknown): boolean {
  if (error === null || typeof error !== "object") return false;
  if ("code" in error && error.code === "P2002") return true;
  if ("sqlState" in error && error.sqlState === "23505") return true;
  if ("cause" in error) return isUniqueConstraintConflict(error.cause);
  return false;
}

export async function GET() {
  const actor = await getOrganizationActor();

  if (!actor) return fail("Unauthorized.", 401);

  const db = createDb();

  try {
    await db.connect();

    if (actor.kind === "platform-admin") {
      const organizations = await db.orm.public.Organization.all();

      return NextResponse.json(
        { success: true, organizations },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const memberships = await db.orm.public.OrganizationMember
      .where({ userId: actor.id, status: "ACTIVE" })
      .all();

    const organizationIds = [
      ...new Set(memberships.map((membership) => membership.organizationId)),
    ];

    const organizationRows =
      organizationIds.length > 0
        ? await db.orm.public.Organization
            .where((organization) => organization.id.in(organizationIds))
            .all()
        : [];

    const organizationById = new Map(
      organizationRows.map((organization) => [organization.id, organization])
    );

    const organizations = memberships.flatMap((membership) => {
      const organization = organizationById.get(membership.organizationId);

      return organization
        ? [{
            ...organization,
            membership: {
              role: membership.role,
              status: membership.status,
              joinedAt: membership.joinedAt,
            },
          }]
        : [];
    });

    return NextResponse.json(
      {
        success: true,
        organizations,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ORGANIZATION GET FAILED:", error);
    return fail("Unable to load organizations.", 500);
  } finally {
    await db.close().catch(() => undefined);
  }
}

export async function POST(request: Request) {
  const actor = await getOrganizationActor();

  if (!actor) return fail("Unauthorized.", 401);

  if (!canCreateOrganization(actor.role)) {
    return fail("You do not have permission to create an organization.", 403);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("Invalid JSON request.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail("A valid organization object is required.", 400);
  }

  const data = body as Record<string, unknown>;

  const name =
    typeof data.name === "string" ? data.name.trim() : "";

  if (name.length < 2 || name.length > 120) {
    return fail("Organization name must be between 2 and 120 characters.", 400);
  }

  if (!isOrganizationType(data.type)) {
    return fail(
      "Organization type must be COACHING_INSTITUTE, SCHOOL, or COLLEGE.",
      400
    );
  }

  const fields = {
    description: optionalText(data, "description", 2000),
    email: optionalText(data, "email", 254),
    phone: optionalText(data, "phone", 30),
    website: optionalText(data, "website", 500),
    address: optionalText(data, "address", 500),
    city: optionalText(data, "city", 120),
    district: optionalText(data, "district", 120),
    state: optionalText(data, "state", 120),
    postalCode: optionalText(data, "postalCode", 20),
  };

  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) {
      return fail(`Invalid ${key} value.`, 400);
    }
  }

  if (fields.email && !isValidOrganizationEmail(fields.email)) {
    return fail("Please provide a valid organization email.", 400);
  }

  if (fields.website && !isValidOrganizationWebsite(fields.website)) {
    return fail("Website must be a valid HTTP or HTTPS URL.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const organization = await db.transaction(async (tx) => {
      const created = await tx.orm.public.Organization.create({
        id: crypto.randomUUID(),
        createdById: actor.id,
        name,
        slug: makeOrganizationSlug(name),
        type: data.type as OrganizationType,
        description: fields.description ?? null,
        email: fields.email ?? null,
        phone: fields.phone ?? null,
        website: fields.website ?? null,
        address: fields.address ?? null,
        city: fields.city ?? null,
        district: fields.district ?? null,
        state: fields.state ?? null,
        postalCode: fields.postalCode ?? null,
        status: "DRAFT",
        verificationStatus: "PENDING",
      });

      await tx.orm.public.OrganizationMember.create({
        id: crypto.randomUUID(),
        organizationId: created.id,
        userId: actor.id,
        role: "OWNER",
        status: "ACTIVE",
        joinedAt: Temporal.Now.instant(),
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Organization created successfully.",
        organization,
        membership: {
          role: "OWNER",
          status: "ACTIVE",
        },
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    if (isUniqueConstraintConflict(error)) {
      return fail("This organization conflicts with an existing record.", 409);
    }

    console.error("ORGANIZATION CREATE FAILED:", error);
    return fail("Unable to create organization.", 500);
  } finally {
    await db.close().catch(() => undefined);
  }
}
