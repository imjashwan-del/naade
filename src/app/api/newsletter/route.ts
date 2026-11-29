import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();

    try {
      await db
        .insert(newsletterSubscribers)
        .values({ email })
        .onConflictDoNothing();
    } catch (dbErr) {
      // In case table is being created or local fallback
      console.warn("Newsletter DB insert skipped:", dbErr);
    }

    return NextResponse.json({
      success: true,
      message: "Thank you for subscribing to The NAADE Letter.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to subscribe at this moment. Please try again." },
      { status: 500 }
    );
  }
}
