import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/* ================= GET GROUP MEMBERS ================= */

export async function GET(
  req: Request,
  context: { params: Promise<{ insuranceId: string }> },
) {
  try {
    const { insuranceId } = await context.params;
    const id = Number(insuranceId);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: "Invalid insuranceId" },
        { status: 400 },
      );
    }

    const groupMembers = await prisma.insuranceGroupMember.findMany({
      where: { insuranceId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        fullName: true,
        mobile: true,
        relation: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ groupMembers });
  } catch (error) {
    console.error("GET_GROUP_MEMBERS_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

/* ================= CREATE GROUP MEMBER ================= */

export async function POST(
  req: Request,
  context: { params: Promise<{ insuranceId: string }> },
) {
  try {
    const { insuranceId } = await context.params;
    const id = Number(insuranceId);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: "Invalid insuranceId" },
        { status: 400 },
      );
    }

    const body = await req.json();
    const { fullName, mobile, relation } = body;

    /* ---------- VALIDATION ---------- */

    if (!fullName || !fullName.trim()) {
      return NextResponse.json(
        { message: "Name is required" },
        { status: 400 },
      );
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { message: "Enter valid 10-digit mobile" },
        { status: 400 },
      );
    }

    if (!relation || !relation.trim()) {
      return NextResponse.json(
        { message: "Relation is required" },
        { status: 400 },
      );
    }

    /* ---------- VERIFY INSURANCE EXISTS ---------- */

    const insurance = await prisma.insurance.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!insurance) {
      return NextResponse.json(
        { message: "Insurance not found" },
        { status: 404 },
      );
    }

    /* ---------- CREATE GROUP MEMBER ---------- */

    const groupMember = await prisma.insuranceGroupMember.create({
      data: {
        insuranceId: id,
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        relation: relation.trim(),
      },
    });

    return NextResponse.json({ success: true, groupMember }, { status: 201 });
  } catch (error) {
    console.error("CREATE_GROUP_MEMBER_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
