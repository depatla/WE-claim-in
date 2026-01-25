import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/* ================= UPDATE INSURANCE ================= */

export async function PUT(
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

    const {
      companyName,
      insuranceNumber,
      insuranceType,
      insuranceFromDate,
      insuranceToDate,
      insuranceAmount,
      category = "SINGLE",
    } = body;

    /* ---------- VALIDATION ---------- */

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
        { message: "To date must be after From date" },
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

    /* ---------- UPDATE INSURANCE & CATEGORY ---------- */

    const insurance = await prisma.insurance.update({
      where: { id },
      data: {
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
          upsert: {
            create: {
              category: category as "SINGLE" | "GROUP",
            },
            update: {
              category: category as "SINGLE" | "GROUP",
            },
          },
        },
      },
    });

    return NextResponse.json({ insurance });
  } catch (error) {
    console.error("UPDATE_INSURANCE_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

/* ================= DELETE INSURANCE ================= */

export async function DELETE(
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

    /* ---------- DELETE NOMINEES FIRST ---------- */
    await prisma.nominee.deleteMany({
      where: { insuranceId: id },
    });

    /* ---------- DELETE GROUP MEMBER NOMINEES ---------- */
    const groupMembers = await prisma.insuranceGroupMember.findMany({
      where: { insuranceId: id },
      select: { id: true },
    });

    if (groupMembers.length > 0) {
      await prisma.groupMemberNominee.deleteMany({
        where: {
          memberId: { in: groupMembers.map((m) => m.id) },
        },
      });
    }

    /* ---------- DELETE GROUP MEMBERS ---------- */
    await prisma.insuranceGroupMember.deleteMany({
      where: { insuranceId: id },
    });

    /* ---------- DELETE INSURANCE CATEGORY ---------- */
    await prisma.insuranceCategory.deleteMany({
      where: { insuranceId: id },
    });

    /* ---------- DELETE INSURANCE ---------- */
    await prisma.insurance.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE_INSURANCE_ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
