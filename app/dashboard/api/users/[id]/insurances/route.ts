import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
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

async function canAccessUser(
  systemUserId: number,
  role: string,
  userId: number,
): Promise<boolean> {
  if (role === "SUPER_ADMIN") return true;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { createdById: true },
  });

  if (!user) return false;

  if (role === "AGENT") {
    return user.createdById === systemUserId;
  }

  if (role === "ADMIN") {
    const agentsCreatedByAdmin = await prisma.systemUser.findMany({
      where: { createdById: systemUserId, role: "AGENT" },
      select: { id: true },
    });
    const agentIds = agentsCreatedByAdmin.map((a) => a.id);
    const allowedCreators = [systemUserId, ...agentIds];
    return allowedCreators.includes(user.createdById);
  }

  return false;
}

/* ================= GET ================= */

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  const auth = getAuthUser(req);
  if (!auth) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const userId = Number(id);
  if (!userId || isNaN(userId)) {
    return NextResponse.json({ message: "Invalid userId" }, { status: 400 });
  }

  // Check if user can access this user's data
  const canAccess = await canAccessUser(auth.id, auth.role, userId);
  if (!canAccess) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  /* ---------- USER ---------- */
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      mobile: true,
      email: true,
    },
  });

  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  /* ---------- INSURANCES ---------- */
  const insurances = await prisma.insurance.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      companyName: true,
      insuranceNumber: true,
      insuranceType: true,
      insuranceFromDate: true,
      insuranceToDate: true,
      insuranceAmount: true,
      createdAt: true,
      updatedAt: true,
      categories: {
        select: {
          id: true,
          category: true,
        },
      },
      groupMembers: {
        select: {
          id: true,
          fullName: true,
          mobile: true,
          relation: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  const insuranceIds = insurances.map((i) => i.id);

  /* ---------- NOMINEES ---------- */
  const nominees =
    insuranceIds.length > 0
      ? await prisma.nominee.findMany({
          where: {
            insuranceId: { in: insuranceIds },
          },
          select: {
            id: true,
            nomineeName: true,
            mobile: true,
            relation: true,
            insuranceId: true,
            createdAt: true,
            updatedAt: true,
          },
        })
      : [];

  /* ---------- MERGE ---------- */
  const result = insurances.map((insurance) => ({
    ...insurance,
    nominees: nominees.filter((n) => n.insuranceId === insurance.id),
  }));

  return NextResponse.json({
    user,
    insurances: result,
  });
}

/* ================= POST ================= */

export async function POST(req: Request) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const {
      userId,
      companyName,
      insuranceNumber,
      insuranceType,
      insuranceFromDate,
      insuranceToDate,
      insuranceAmount,
      category = "SINGLE",
    } = body;

    /* ---------- VALIDATION ---------- */

    if (!userId || isNaN(Number(userId))) {
      return NextResponse.json({ message: "Invalid userId" }, { status: 400 });
    }

    if (
      !companyName ||
      !insuranceNumber ||
      !insuranceType ||
      !insuranceFromDate ||
      !insuranceToDate
    ) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 },
      );
    }

    if (new Date(insuranceToDate) <= new Date(insuranceFromDate)) {
      return NextResponse.json(
        { message: "Insurance To Date must be after From Date" },
        { status: 400 },
      );
    }

    if (
      insuranceAmount !== undefined &&
      insuranceAmount !== "" &&
      Number(insuranceAmount) <= 0
    ) {
      return NextResponse.json(
        { message: "Insurance amount must be greater than 0" },
        { status: 400 },
      );
    }

    if (!["SINGLE", "GROUP"].includes(category)) {
      return NextResponse.json(
        { message: "Invalid insurance category" },
        { status: 400 },
      );
    }

    /* ---------- CHECK USER & PERMISSIONS ---------- */
    const userExists = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: { id: true, createdById: true },
    });

    if (!userExists) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Check if user can create insurance for this user
    const canAccess = await canAccessUser(auth.id, auth.role, Number(userId));
    if (!canAccess) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    /* ---------- CREATE INSURANCE WITH CATEGORY ---------- */
    const insurance = await prisma.insurance.create({
      data: {
        userId: Number(userId),
        companyName: companyName.trim(),
        insuranceNumber: insuranceNumber.trim(),
        insuranceType: insuranceType.trim(),
        insuranceFromDate: new Date(insuranceFromDate),
        insuranceToDate: new Date(insuranceToDate),
        insuranceAmount:
          insuranceAmount && insuranceAmount !== ""
            ? new Prisma.Decimal(insuranceAmount)
            : null,
        categories: {
          create: {
            category: category as "SINGLE" | "GROUP",
          },
        },
      },
    });

    return NextResponse.json({ success: true, insurance }, { status: 201 });
  } catch (error) {
    console.error("CREATE_INSURANCE_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
