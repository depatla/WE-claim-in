import { NextRequest, NextResponse } from "next/server";
import { verify } from "jsonwebtoken";

type UserPayload = {
  id: number;
  role: "SUPER_ADMIN" | "ADMIN" | "AGENT";
};

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth_token")?.value;
    if (!token) {
      return NextResponse.json(
        { error: "No auth token found", authenticated: false },
        { status: 401 },
      );
    }

    const decoded = verify(token, process.env.JWT_SECRET || "secret");
    const user = decoded as UserPayload;

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        role: user.role,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        authenticated: false,
        error:
          error instanceof Error ? error.message : "Token verification failed",
      },
      { status: 401 },
    );
  }
}
