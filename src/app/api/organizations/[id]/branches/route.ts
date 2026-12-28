import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getOrganizationActor } from "@/lib/organization-authorization";
import { canManageOrganizationBranches } from "@/lib/organization-branch-permissions";
import { createDb } from "@/lib/db";
import { validateOrganizationBranch } from "@/lib/validation/organization-branch";
import { classifyOrganizationBranchConflict } from "@/lib/organization-branch-errors";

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

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const actor = await getOrganizationActor();

  if (!actor) return fail("Unauthorized.", 401);

  const { id } = await params;

  if (!id?.trim() || id.length > 128) {
    return fail("Invalid organization ID.", 400);
  }

  const db = createDb();

  try {
    await db.connect();

    if (actor.kind !== "platform-admin") {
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
    }

    const branches = await db.orm.public.OrganizationBranch
      .where({ organizationId: id })
      .all();

    return NextResponse.json(
      {
        success: true,
        branches,
        count: branches.length,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("ORGANIZATION BRANCH LIST FAILED:", error);
    return fail("Unable to load organization branches.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ORGANIZATION BRANCH DB CLOSE FAILED:", error);
    });
  }
}

export async function POST(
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
    return fail("Request body must contain valid JSON.", 400);
  }

  const validation = validateOrganizationBranch(body);

  if (!validation.success) {
    return fail(validation.error, 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const branch = await db.transaction(async (tx) => {
      if (actor.kind !== "platform-admin") {
        const membership = await tx.orm.public.OrganizationMember
          .where({
            organizationId: id,
            userId: actor.id,
            status: "ACTIVE",
          })
          .first();

        if (!membership) {
          throw new Error("ORGANIZATION_NOT_FOUND");
        }

        if (!canManageOrganizationBranches(membership.role)) {
          throw new Error("ORGANIZATION_BRANCH_FORBIDDEN");
        }
      }

      const organization = await tx.orm.public.Organization
        .where({ id })
        .first();

      if (!organization) {
        throw new Error("ORGANIZATION_NOT_FOUND");
      }

      if (validation.data.isHeadquarters) {
        const existingHeadquarters =
          await tx.orm.public.OrganizationBranch
            .where({
              organizationId: id,
              isHeadquarters: true,
            })
            .first();

        if (existingHeadquarters) {
          throw new Error("ORGANIZATION_HEADQUARTERS_ALREADY_EXISTS");
        }
      }

      return await tx.orm.public.OrganizationBranch.create({
        id: crypto.randomUUID(),
        organizationId: id,
        ...validation.data,
        createdAt: Temporal.Now.instant(),
        updatedAt: Temporal.Now.instant(),
      });
    });

    return NextResponse.json(
      {
        success: true,
        message: "Organization branch created successfully.",
        branch,
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "ORGANIZATION_NOT_FOUND") {
      return fail("Organization not found.", 404);
    }

    if (error instanceof Error && error.message === "ORGANIZATION_BRANCH_FORBIDDEN") {
      return fail(
        "Only organization owners and admins can create branches.",
        403,
      );
    }

    if (
      error instanceof Error &&
      error.message === "ORGANIZATION_HEADQUARTERS_ALREADY_EXISTS"
    ) {
      return fail(
        "This organization already has a headquarters branch.",
        409,
      );
    }

    const conflict = classifyOrganizationBranchConflict(error);

    if (conflict === "HEADQUARTERS_CONFLICT") {
      return fail(
        "This organization already has a headquarters branch.",
        409,
      );
    }

    if (conflict === "BRANCH_NAME_CONFLICT") {
      return fail(
        "A branch with this name already exists in the organization.",
        409,
      );
    }

    if (conflict === "UNIQUE_CONFLICT") {
      return fail(
        "This update conflicts with an existing organization branch record.",
        409,
      );
    }

    console.error("ORGANIZATION BRANCH CREATE FAILED:", error);
    return fail("Unable to create organization branch.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ORGANIZATION BRANCH DB CLOSE FAILED:", error);
    });
  }
}
