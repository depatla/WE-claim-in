import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

/* =======================
   AUTH HELPER
======================= */
function getAuthUser(req: Request): { id: number; role: string } | null {
  const cookie = req.headers.get("cookie");
  if (!cookie) return null;

  const token = cookie
    .split("; ")
    .find((c) => c.startsWith("auth_token="))
    ?.replace("auth_token=", "");

  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET!) as {
      id: number;
      role: string;
    };
  } catch {
    return null;
  }
}

/* =======================
   UPDATE USER
======================= */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;

    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get the user to check who created them
    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
      select: { createdById: true },
    });

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Permission check: AGENT can only edit own users, ADMIN can edit own and agents' users
    if (auth.role === "AGENT" && user.createdById !== auth.id) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (auth.role === "ADMIN") {
      // Check if user was created by this admin or by an agent created by this admin
      const agentsCreatedByAdmin = await prisma.systemUser.findMany({
        where: { createdById: auth.id, role: "AGENT" },
        select: { id: true },
      });
      const agentIds = agentsCreatedByAdmin.map((a) => a.id);
      const allowedCreators = [auth.id, ...agentIds];

      if (!allowedCreators.includes(user.createdById)) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
      }
    }

    const body = await req.json();

    const allowedProofTypes = ["AADHAR", "PAN"];
    if (!allowedProofTypes.includes(body.proofType)) {
      return NextResponse.json(
        { message: "Invalid proofType" },
        { status: 400 },
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: Number(id) },
      data: {
        fullName: body.fullName,
        mobile: body.mobile,
        email: body.email || null,
        proofType: body.proofType,
        proofNumber: body.proofNumber,
      },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update user" },
      { status: 500 },
    );
  }
}

/* =======================
   DELETE USER
======================= */
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;

    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (auth.role === "AGENT") {
      return NextResponse.json(
        { message: "Agents cannot delete users" },
        { status: 403 },
      );
    }

    // Get the user to check who created them
    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
      select: { createdById: true },
    });

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // ADMIN can only delete users created by self or their agents
    if (auth.role === "ADMIN") {
      const agentsCreatedByAdmin = await prisma.systemUser.findMany({
        where: { createdById: auth.id, role: "AGENT" },
        select: { id: true },
      });
      const agentIds = agentsCreatedByAdmin.map((a) => a.id);
      const allowedCreators = [auth.id, ...agentIds];

      if (!allowedCreators.includes(user.createdById)) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
      }
    }

    await prisma.user.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete user" },
      { status: 500 },
    );
  }
}
