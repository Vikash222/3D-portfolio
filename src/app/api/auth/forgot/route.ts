import { NextResponse } from "next/server";
import { isCmsConfigured, isSameOrigin } from "@/lib/auth";
import { clearPasswordResetOtp, createPasswordResetOtp } from "@/lib/auth-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendPasswordResetOtpEmail } from "@/lib/send-alert";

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
  const rate = await checkRateLimit(`otp-req:${ip}`, 3, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many OTP requests. Retry in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const otp = await createPasswordResetOtp();
  const sent = await sendPasswordResetOtpEmail(otp);
  if (!sent.sent) {
    await clearPasswordResetOtp();
    return NextResponse.json({ error: sent.error }, { status: 503 });
  }

  return NextResponse.json({
    ok: true,
    maskedEmail: sent.maskedEmail,
    expiresInMinutes: 10,
  });
}
