import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verify } from "jsonwebtoken";

type UserPayload = {
  id: number;
  role: "SUPER_ADMIN" | "ADMIN" | "AGENT";
};

async function getUser(request: NextRequest): Promise<UserPayload | null> {
  try {
    const token = request.cookies.get("auth_token")?.value;
    if (!token) return null;
    const decoded = verify(token, process.env.JWT_SECRET || "secret");
    return decoded as UserPayload;
  } catch {
    return null;
  }
}

async function getAccessibleUserIds(
  systemUser: UserPayload,
): Promise<number[]> {
  if (systemUser.role === "SUPER_ADMIN") {
    const allUsers = await prisma.user.findMany({ select: { id: true } });
    return allUsers.map((u) => u.id);
  }

  if (systemUser.role === "ADMIN") {
    const createdByAdmin = await prisma.user.findMany({
      where: { createdById: systemUser.id },
      select: { id: true },
    });

    const agentsCreatedByAdmin = await prisma.systemUser.findMany({
      where: { createdById: systemUser.id, role: "AGENT" },
      select: { id: true },
    });

    const agentIds = agentsCreatedByAdmin.map((a) => a.id);

    const usersCreatedByAgents = await prisma.user.findMany({
      where: { createdById: { in: agentIds } },
      select: { id: true },
    });

    const allIds = [
      ...createdByAdmin.map((u) => u.id),
      ...usersCreatedByAgents.map((u) => u.id),
    ];
    return [...new Set(allIds)];
  }

  const ownUsers = await prisma.user.findMany({
    where: { createdById: systemUser.id },
    select: { id: true },
  });
  return ownUsers.map((u) => u.id);
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accessibleUserIds = await getAccessibleUserIds(user);

    const recentUsers = await prisma.user.findMany({
      where: { id: { in: accessibleUserIds } },
      select: {
        id: true,
        fullName: true,
        mobile: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return NextResponse.json({ users: recentUsers });
  } catch (error) {
    console.error("Error fetching recent users:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
