import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { createDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const db = createDb();

  try {
    await db.connect();

    const [
      users,
      tutors,
      students,
      parents,
      tutorProfiles,
      studentProfiles,
      parentProfiles,
      batches,
      pendingAchievements,
      verifiedAchievements,
      unverifiedAchievements,
      payments,
      attendance,
    ] = await Promise.all([
      db.orm.public.User.all(),
      db.orm.public.User.where({ role: "TUTOR" }).all(),
      db.orm.public.User.where({ role: "STUDENT" }).all(),
      db.orm.public.User.where({ role: "PARENT" }).all(),
      db.orm.public.TutorProfile.all(),
      db.orm.public.StudentProfile.all(),
      db.orm.public.ParentProfile.all(),
      db.orm.public.Batch.all(),
      db.orm.public.TutorAchievement.where({
        verificationStatus: "PENDING",
        archivedAt: null,
      }).all(),
      db.orm.public.TutorAchievement.where({
        verificationStatus: "VERIFIED",
        archivedAt: null,
      }).all(),
      db.orm.public.TutorAchievement.where({
        verificationStatus: "UNVERIFIED",
        archivedAt: null,
      }).all(),
      db.orm.public.FeePayment.all(),
      db.orm.public.Attendance.all(),
    ]);

    const activeBatches = batches.filter(
      (batch) => batch.status === "ACTIVE"
    );

    const tutorProfileUserIds = new Set(
      tutorProfiles.map((profile) => profile.userId)
    );
    const studentProfileUserIds = new Set(
      studentProfiles.map((profile) => profile.userId)
    );
    const parentProfileUserIds = new Set(
      parentProfiles.map((profile) => profile.userId)
    );

    const missingTutorProfiles = tutors.filter(
      (user) => !tutorProfileUserIds.has(user.id)
    ).length;
    const missingStudentProfiles = students.filter(
      (user) => !studentProfileUserIds.has(user.id)
    ).length;
    const missingParentProfiles = parents.filter(
      (user) => !parentProfileUserIds.has(user.id)
    ).length;

    const totalRoleUsers = tutors.length + students.length + parents.length;
    const missingProfiles =
      missingTutorProfiles +
      missingStudentProfiles +
      missingParentProfiles;

    const profileHealth = {
      status: missingProfiles === 0 ? "HEALTHY" : "ATTENTION_REQUIRED",
      totalRoleUsers,
      usersWithProfile: totalRoleUsers - missingProfiles,
      missingProfiles,
      byRole: {
        tutors: missingTutorProfiles,
        students: missingStudentProfiles,
        parents: missingParentProfiles,
      },
    };

    const paymentSummary = {
      total: payments.length,
      pending: payments.filter((payment) => payment.status === "PENDING").length,
      confirmed: payments.filter((payment) => payment.status === "CONFIRMED").length,
      rejected: payments.filter((payment) => payment.status === "REJECTED").length,
    };

    const attendanceSummary = {
      totalRecords: attendance.length,
      present: attendance.filter((item) => item.status === "PRESENT").length,
      absent: attendance.filter((item) => item.status === "ABSENT").length,
    };

    return NextResponse.json({
      success: true,
      generatedAt: new Date().toISOString(),
      overview: {
        users: {
          total: users.length,
          tutors: tutors.length,
          students: students.length,
          parents: parents.length,
          admins: users.filter((user) => user.role === "ADMIN").length,
          tutorProfiles: tutorProfiles.length,
          studentProfiles: studentProfiles.length,
          parentProfiles: parentProfiles.length,
        },
        profileHealth,
        academics: {
          totalBatches: batches.length,
          activeBatches: activeBatches.length,
          attendance: attendanceSummary,
        },
        achievements: {
          pending: pendingAchievements.length,
          verified: verifiedAchievements.length,
          unverified: unverifiedAchievements.length,
        },
        payments: paymentSummary,
      },
    }, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("ADMIN OVERVIEW GET FAILED:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load Admin overview." },
      { status: 500 }
    );
  } finally {
    await db.close().catch((error) => {
      console.error("ADMIN OVERVIEW DB CLOSE FAILED:", error);
    });
  }
}
