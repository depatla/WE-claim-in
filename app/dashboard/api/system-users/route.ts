import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

/* ================= AUTH HELPER ================= */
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

/* =========================
   GET SYSTEM USERS
========================= */
export async function GET(req: Request) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    let whereCondition: any = {};

    // SUPER_ADMIN can see all users
    // ADMIN can see agents created by them
    // AGENT cannot see system users
    if (auth.role === "SUPER_ADMIN") {
      whereCondition = {};
    } else if (auth.role === "ADMIN") {
      whereCondition = { createdById: auth.id };
    } else {
      return NextResponse.json(
        { message: "Agents cannot view system users" },
        { status: 403 },
      );
    }

    const users = await prisma.systemUser.findMany({
      where: whereCondition,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET SYSTEM USERS ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch system users" },
      { status: 500 },
    );
  }
}

/* =========================
   CREATE SYSTEM USER
========================= */
export async function POST(req: Request) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Only SUPER_ADMIN and ADMIN can create system users
    if (auth.role !== "SUPER_ADMIN" && auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Only admins can create system users" },
        { status: 403 },
      );
    }

    const body = await req.json();

    // Validate role
    const allowedRoles =
      auth.role === "SUPER_ADMIN" ? ["ADMIN", "AGENT"] : ["AGENT"];
    if (!allowedRoles.includes(body.role)) {
      return NextResponse.json(
        { message: `Invalid role. Allowed: ${allowedRoles.join(", ")}` },
        { status: 400 },
      );
    }

    // Hash default password "weclaim"
    const defaultPassword = await bcrypt.hash("weclaim", 10);

    const user = await prisma.systemUser.create({
      data: {
        name: body.name,
        email: body.email || null,
        password: body.password || defaultPassword,
        role: body.role,
        status: "ACTIVE",
        createdById: auth.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("CREATE SYSTEM USER ERROR:", error);
    return NextResponse.json(
      { message: "Failed to create system user" },
      { status: 500 },
    );
  }
}
