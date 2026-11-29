import { NextRequest, NextResponse } from "next/server";
import { createAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ADMIN_PIN = process.env.ADMIN_PIN || "jashwan091203";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    
    // Accept pin, password, or credentials
    const enteredPin = String(body?.pin || body?.password || "").trim();

    if (!enteredPin) {
      return NextResponse.json(
        { error: "Please enter the admin PIN code" },
        { status: 400 },
      );
    }

    if (enteredPin !== ADMIN_PIN) {
      return NextResponse.json(
        { error: "Invalid PIN code. Please check and try again." },
        { status: 401 },
      );
    }

    // PIN is valid: grant secure session cookie
    await createAdminSession({ adminId: 1, email: "imjashwan@gmail.com" });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Unable to complete login. Please try again." },
      { status: 500 },
    );
  }
}
