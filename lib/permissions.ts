import { system_role } from "@prisma/client";
import prisma from "@/lib/prisma";

export type UserContext = {
  id: number;
  role: system_role;
  name: string;
  email: string;
};

/**
 * Get accessible user IDs based on role
 * SUPER_ADMIN: all users
 * ADMIN: users created by this admin
 * AGENT: only self
 */
export async function getAccessibleUserIds(
  systemUser: UserContext,
): Promise<number[]> {
  if (systemUser.role === "SUPER_ADMIN") {
    // Get all system users
    const allUsers = await prisma.systemUser.findMany({
      select: { id: true },
    });
    return allUsers.map((u) => u.id);
  }

  if (systemUser.role === "ADMIN") {
    // Get self and all agents created by this admin
    const admin = await prisma.systemUser.findUnique({
      where: { id: systemUser.id },
      select: {
        id: true,
        agents: {
          select: { id: true },
        },
      },
    });

    if (!admin) return [];
    return [admin.id, ...admin.agents.map((a) => a.id)];
  }

  // AGENT: only self
  return [systemUser.id];
}

/**
 * Check if user has access to view specific customer users
 */
export async function canAccessUsers(
  systemUser: UserContext,
  createdByIds: number[],
): Promise<boolean> {
  if (systemUser.role === "SUPER_ADMIN") return true;

  if (systemUser.role === "ADMIN") {
    // Admin can access users created by self or agents they created
    const accessibleIds = await getAccessibleUserIds(systemUser);
    return createdByIds.every((id) => accessibleIds.includes(id));
  }

  // AGENT can only access their own users
  return createdByIds.every((id) => id === systemUser.id);
}

/**
 * Check if user can access a specific insurance/customer
 */
export async function canAccessUser(
  systemUser: UserContext,
  createdById: number,
): Promise<boolean> {
  if (systemUser.role === "SUPER_ADMIN") return true;

  if (systemUser.role === "ADMIN") {
    const accessibleIds = await getAccessibleUserIds(systemUser);
    return accessibleIds.includes(createdById);
  }

  // AGENT can only access their own users
  return createdById === systemUser.id;
}
