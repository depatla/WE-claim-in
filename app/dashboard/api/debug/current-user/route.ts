import { NextRequest, NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import prisma from "@/lib/prisma";

type UserPayload = {
  id: number;
  role: "SUPER_ADMIN" | "ADMIN" | "AGENT";
};

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "No token" }, { status: 401 });
    }

    const decoded = verify(token, process.env.JWT_SECRET || "secret");
    const user = decoded as UserPayload;

    // Fetch full user data
    const systemUser = await prisma.systemUser.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json({
      currentUser: systemUser,
      tokenData: user,
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: "Failed to get current user" },
      { status: 500 },
    );
  }
}
