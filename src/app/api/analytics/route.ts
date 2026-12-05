import { connection, NextResponse } from "next/server";
import {
  analyticsEventSchema,
  readAnalytics,
  resetAnalytics,
  trackAnalyticsEvent,
} from "@/lib/analytics-store";
import { requireCmsAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET() {
  await connection();
  const auth = await requireCmsAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const data = await readAnalytics();
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = await checkRateLimit(`analytics:${ip}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  try {
    const body = (await request.json()) as { event?: unknown };
    const parsed = analyticsEventSchema.safeParse(body.event);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }
    const data = await trackAnalyticsEvent(parsed.data);
    return NextResponse.json({ ok: true, pageViews: data.pageViews, resumeDownloads: data.resumeDownloads });
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const data = await resetAnalytics();
  return NextResponse.json({ ok: true, data });
}
