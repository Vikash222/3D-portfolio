import { NextResponse } from "next/server";
import {
  createSessionToken,
  isCmsAuthenticated,
  isCmsConfigured,
  isSameOrigin,
  SESSION_COOKIE,
  verifyCmsPassword,
} from "@/lib/auth";
import { readPasswordOverride } from "@/lib/auth-store";
import { checkRateLimit, clearRateLimit, getClientIp } from "@/lib/rate-limit";

const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 5;

export async function GET() {
  const authenticated = await isCmsAuthenticated();
  return NextResponse.json({ authenticated }, { headers: { "Cache-Control": "no-store" } });
}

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
  const limitKey = `auth:${ip}`;
  const rate = await checkRateLimit(limitKey, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Retry in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  try {
    const body = (await request.json()) as { password?: unknown };
    const password = typeof body.password === "string" ? body.password : "";
    if (!password || !(await verifyCmsPassword(password))) {
      return NextResponse.json({ error: "Invalid CMS password." }, { status: 401 });
    }
    await clearRateLimit(limitKey);
    const override = await readPasswordOverride();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(
      SESSION_COOKIE,
      createSessionToken(Date.now(), override?.updatedAt ?? "env"),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 7,
      },
    );
    return res;
  } catch {
    return NextResponse.json({ error: "Malformed request body." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
