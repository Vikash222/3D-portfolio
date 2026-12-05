import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, isCmsConfigured, isSameOrigin, SESSION_COOKIE } from "@/lib/auth";
import { savePasswordOverride, verifyAndConsumeOtp } from "@/lib/auth-store";
import { checkRateLimit, clearRateLimit, getClientIp } from "@/lib/rate-limit";

const resetSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  newPassword: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export async function POST(request: Request) {
  if (!isCmsConfigured()) {
    return NextResponse.json(
      { error: "CMS_PASSWORD and CMS_SECRET must be set in environment variables." },
      { status: 503 },
    );
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }
  const ip = getClientIp(request);
  const verifyKey = `otp-verify:${ip}`;
  const rate = await checkRateLimit(verifyKey, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many reset attempts. Retry in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid OTP or password." },
        { status: 400 },
      );
    }
    const result = await verifyAndConsumeOtp(parsed.data.otp);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }
    const saved = await savePasswordOverride(parsed.data.newPassword);
    await Promise.all([clearRateLimit(`auth:${ip}`), clearRateLimit(verifyKey)]);

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, createSessionToken(Date.now(), saved.updatedAt), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Malformed request body." }, { status: 400 });
  }
}
