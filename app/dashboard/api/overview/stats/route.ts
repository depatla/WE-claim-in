import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verify } from "jsonwebtoken";
import { Prisma } from "@prisma/client";

type UserPayload = {
  id: number;
  role: "SUPER_ADMIN" | "ADMIN" | "AGENT";
};

async function getUser(request: NextRequest): Promise<UserPayload | null> {
  try {
    const token = request.cookies.get("auth_token")?.value;
    console.log("🔐 Token present:", !!token);
    if (!token) return null;
    const decoded = verify(token, process.env.JWT_SECRET || "secret");
    console.log("✅ Decoded token:", decoded);
    return decoded as UserPayload;
  } catch (error) {
    console.error("❌ Token verification failed:", error);
    return null;
  }
}

async function getAccessibleUserIds(
  systemUser: UserPayload,
): Promise<number[]> {
  console.log(
    "🔍 Getting accessible users for role:",
    systemUser.role,
    "User ID:",
    systemUser.id,
  );

  if (systemUser.role === "SUPER_ADMIN") {
    // SUPER_ADMIN can see all users
    const allUsers = await prisma.user.findMany({ select: { id: true } });
    console.log("✅ SUPER_ADMIN - All users count:", allUsers.length);
    return allUsers.map((u) => u.id);
  }

  if (systemUser.role === "ADMIN") {
    // ADMIN can see users created by self and by agents they created
    const createdByAdmin = await prisma.user.findMany({
      where: { createdById: systemUser.id },
      select: { id: true },
    });
    console.log("✅ ADMIN - Users created by self:", createdByAdmin.length);

    // Also get agents created by this admin
    const agentsCreatedByAdmin = await prisma.systemUser.findMany({
      where: { createdById: systemUser.id, role: "AGENT" },
      select: { id: true },
    });
    console.log(
      "✅ ADMIN - Agents created by self:",
      agentsCreatedByAdmin.length,
    );

    const agentIds = agentsCreatedByAdmin.map((a) => a.id);

    // Get users created by these agents
    const usersCreatedByAgents =
      agentIds.length > 0
        ? await prisma.user.findMany({
            where: { createdById: { in: agentIds } },
            select: { id: true },
          })
        : [];
    console.log(
      "✅ ADMIN - Users created by agents:",
      usersCreatedByAgents.length,
    );

    const allIds = [
      ...createdByAdmin.map((u) => u.id),
      ...usersCreatedByAgents.map((u) => u.id),
    ];
    const uniqueIds = [...new Set(allIds)];
    console.log("✅ ADMIN - Total unique accessible users:", uniqueIds.length);
    return uniqueIds;
  }

  // AGENT can see only their own users
  const ownUsers = await prisma.user.findMany({
    where: { createdById: systemUser.id },
    select: { id: true },
  });
  console.log("✅ AGENT - Own users count:", ownUsers.length);
  return ownUsers.map((u) => u.id);
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request);
    if (!user) {
      console.log("❌ No user token found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("📊 User authenticated:", user.id, "Role:", user.role);

    const accessibleUserIds = await getAccessibleUserIds(user);
    console.log("📈 Accessible user IDs count:", accessibleUserIds.length);
    console.log(
      "📋 Sample accessible user IDs (first 5):",
      accessibleUserIds.slice(0, 5),
    );

    // Get stats
    const totalUsers = accessibleUserIds.length;
    console.log(
      "✅ Total Users:",
      totalUsers,
      "For user ID:",
      user.id,
      "With role:",
      user.role,
    );

    const totalInsurances = await prisma.insurance.count({
      where: { userId: { in: accessibleUserIds } },
    });
    console.log("✅ Total Insurances:", totalInsurances);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeInsurances = await prisma.insurance.count({
      where: {
        userId: { in: accessibleUserIds },
        insuranceToDate: { gte: today },
      },
    });
    console.log("✅ Active Insurances:", activeInsurances);

    const expiredInsurances = await prisma.insurance.count({
      where: {
        userId: { in: accessibleUserIds },
        insuranceToDate: { lt: today },
      },
    });
    console.log("✅ Expired Insurances:", expiredInsurances);

    let totalAgents = undefined;
    if (user.role === "SUPER_ADMIN") {
      const result = await prisma.$queryRaw<
        Array<{ count: bigint }>
      >`SELECT COUNT(*) as count FROM system_users WHERE role = ${"AGENT"}`;
      totalAgents = Number(result[0]?.count || 0);
      console.log("✅ Total Agents (SUPER_ADMIN):", totalAgents);
    } else if (user.role === "ADMIN") {
      const result = await prisma.$queryRaw<
        Array<{ count: bigint }>
      >`SELECT COUNT(*) as count FROM system_users WHERE created_by_id = ${user.id} AND role = ${"AGENT"}`;
      totalAgents = Number(result[0]?.count || 0);
      console.log("✅ Total Agents (ADMIN):", totalAgents);
    }

    const response = {
      stats: {
        totalUsers,
        totalInsurances,
        totalAgents,
        activeInsurances,
        expiredInsurances,
      },
    };
    console.log("📤 Sending response:", JSON.stringify(response));
    return NextResponse.json(response);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("❌ Error fetching stats:", errorMessage);
    console.error("❌ Full error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: errorMessage,
      },
      { status: 500 },
    );
  }
}
