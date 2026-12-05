import { after, connection, NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateVapidKeys, readPushSubscriptions } from "@/lib/push-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { checkDatabaseHealth, reportSystemAlert } from "@/lib/system-alerts";

const clientErrorSchema = z.object({
  source: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(500),
  path: z.string().trim().max(120).optional(),
});

export async function GET() {
  await connection();
  const db = await checkDatabaseHealth();
  const timestamp = new Date().toISOString();

  if (db.status === "error") {
    await reportSystemAlert("Database Failure", db.error ?? "Connection failed", "/api/health");
    return NextResponse.json(
      { ok: false, status: "degraded", db: db.status, latencyMs: db.latencyMs, error: "Database unreachable", timestamp },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let pushDevices = 0;
  try {
    const [subs] = await Promise.all([readPushSubscriptions(), getOrCreateVapidKeys()]);
    pushDevices = subs.length;
  } catch {
    // Cache warmup is best-effort
  }

  return NextResponse.json(
    {
      ok: true,
      status: "healthy",
      db: db.status,
      latencyMs: db.latencyMs,
      pushDevices,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = await checkRateLimit(`health-err:${ip}`, 10, 60 * 1000, { memoryOnly: true });
  if (!rate.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  try {
    const body = await request.json();
    const parsed = clientErrorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const { source, message, path } = parsed.data;
    after(async () => {
      await reportSystemAlert(source, message, path ? `Route: ${path}` : undefined);
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
