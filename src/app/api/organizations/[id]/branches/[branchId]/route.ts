import { NextResponse } from "next/server";
import { Temporal } from "@js-temporal/polyfill";
import { getOrganizationActor } from "@/lib/organization-authorization";
import { canManageOrganizationBranches } from "@/lib/organization-branch-permissions";
import { createDb } from "@/lib/db";
import { validateOrganizationBranchUpdate } from "@/lib/validation/organization-branch";
import { classifyOrganizationBranchConflict } from "@/lib/organization-branch-errors";

type RouteContext = {
  params: Promise<{ id: string; branchId: string }>;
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

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const actor = await getOrganizationActor();

  if (!actor) return fail("Unauthorized.", 401);

  const { id, branchId } = await params;

  if (!id?.trim() || id.length > 128) {
    return fail("Invalid organization ID.", 400);
  }

  if (!branchId?.trim() || branchId.length > 128) {
    return fail("Invalid branch ID.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("Request body must contain valid JSON.", 400);
  }

  const validation = validateOrganizationBranchUpdate(body);

  if (!validation.success) {
    return fail(validation.error, 400);
  }

  const db = createDb();

  try {
    await db.connect();

    const updated = await db.transaction(async (tx) => {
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

      const existingBranch = await tx.orm.public.OrganizationBranch
        .where({
          id: branchId,
          organizationId: id,
        })
        .first();

      if (!existingBranch) {
        return null;
      }

      if (validation.data.isHeadquarters === true) {
        const headquarters = await tx.orm.public.OrganizationBranch
          .where({
            organizationId: id,
            isHeadquarters: true,
          })
          .all();

        const conflictingHeadquarters = headquarters.find(
          (branch) => branch.id !== branchId,
        );

        if (conflictingHeadquarters) {
          throw new Error("ORGANIZATION_HEADQUARTERS_ALREADY_EXISTS");
        }
      }

      await tx.orm.public.OrganizationBranch
        .where({
          id: branchId,
          organizationId: id,
        })
        .update({
          ...validation.data,
          updatedAt: Temporal.Now.instant(),
        });

      return await tx.orm.public.OrganizationBranch
        .where({
          id: branchId,
          organizationId: id,
        })
        .first();
    });

    if (!updated) {
      return fail("Branch not found.", 404);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Organization branch updated successfully.",
        branch: updated,
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "ORGANIZATION_NOT_FOUND") {
      return fail("Organization not found.", 404);
    }

    if (error instanceof Error && error.message === "ORGANIZATION_BRANCH_FORBIDDEN") {
      return fail(
        "Only organization owners and admins can update branches.",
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

    console.error("ORGANIZATION BRANCH UPDATE FAILED:", error);
    return fail("Unable to update organization branch.", 500);
  } finally {
    await db.close().catch((error) => {
      console.error("ORGANIZATION BRANCH DB CLOSE FAILED:", error);
    });
  }
}
