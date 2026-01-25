import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/* ================= DELETE GROUP MEMBER ================= */

export async function DELETE(
  req: Request,
  context: { params: Promise<{ memberId: string }> },
) {
  try {
    const { memberId } = await context.params;
    const id = Number(memberId);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: "Invalid memberId" },
        { status: 400 },
      );
    }

    /* ---------- DELETE MEMBER NOMINEES FIRST ---------- */
    await prisma.groupMemberNominee.deleteMany({
      where: { memberId: id },
    });

    /* ---------- DELETE GROUP MEMBER ---------- */
    await prisma.insuranceGroupMember.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE_GROUP_MEMBER_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

/* ================= UPDATE GROUP MEMBER ================= */

export async function PUT(
  req: Request,
  context: { params: Promise<{ memberId: string }> },
) {
  try {
    const { memberId } = await context.params;
    const id = Number(memberId);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: "Invalid memberId" },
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

    /* ---------- UPDATE GROUP MEMBER ---------- */

    const groupMember = await prisma.insuranceGroupMember.update({
      where: { id },
      data: {
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        relation: relation.trim(),
      },
    });

    return NextResponse.json({ groupMember });
  } catch (error) {
    console.error("UPDATE_GROUP_MEMBER_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
