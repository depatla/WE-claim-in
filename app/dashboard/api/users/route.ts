import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

/* ---------------- AUTH HELPER ---------------- */
function getUserAuthFromRequest(
  req: Request,
): { id: number; role: string } | null {
  const cookie = req.headers.get("cookie");
  if (!cookie) return null;

  const token = cookie
    .split("; ")
    .find((c) => c.startsWith("auth_token="))
    ?.replace("auth_token=", "");

  if (!token) return null;

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: number;
      role: string;
    };
    return payload;
  } catch {
    return null;
  }
}

async function getAccessibleUserIds(
  systemUserId: number,
  role: string,
): Promise<number[]> {
  if (role === "SUPER_ADMIN") {
    const allUsers = await prisma.user.findMany({ select: { id: true } });
    return allUsers.map((u) => u.id);
  }

  if (role === "ADMIN") {
    const createdByAdmin = await prisma.user.findMany({
      where: { createdById: systemUserId },
      select: { id: true },
    });

    const agentsCreatedByAdmin = await prisma.systemUser.findMany({
      where: { createdById: systemUserId, role: "AGENT" },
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
    where: { createdById: systemUserId },
    select: { id: true },
  });
  return ownUsers.map((u) => u.id);
}

/* ---------------- GET USERS ---------------- */
export async function GET(req: Request) {
  console.log("Fetching users");
  try {
    const auth = getUserAuthFromRequest(req);

    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const accessibleUserIds = await getAccessibleUserIds(auth.id, auth.role);

    const users = await prisma.user.findMany({
      where: { id: { in: accessibleUserIds } },
      select: {
        id: true,
        fullName: true,
        mobile: true,
        email: true,
        proofType: true,
        proofNumber: true,
        createdAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { message: "Failed to fetch users" },
      { status: 500 },
    );
  }
}

/* ---------------- CREATE USER ---------------- */
export async function POST(req: Request) {
  try {
    console.log("Creating new user");
    const auth = getUserAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    console.log("Creating user:", body);

    const allowedProofTypes = ["AADHAR", "PAN"];
    if (body.proofType && !allowedProofTypes.includes(body.proofType)) {
      return NextResponse.json(
        {
          message:
            "Invalid proofType. Allowed: " + allowedProofTypes.join(", "),
        },
        { status: 400 },
      );
    }

    const user = await prisma.user.create({
      data: {
        fullName: body.fullName,
        mobile: body.mobile,
        email: body.email || null,
        proofType: body.proofType,
        proofNumber: body.proofNumber,
        createdById: auth.id,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { message: "Failed to create user" },
      { status: 500 },
    );
  }
}
