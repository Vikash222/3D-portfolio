import { connection, NextResponse } from "next/server";
import {
  analyticsEventSchema,
  readAnalytics,
  resetAnalytics,
  trackAnalyticsEvent,
} from "@/lib/analytics-store";
import { isCmsAuthenticated } from "@/lib/auth";

export async function GET() {
  await connection();
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await readAnalytics();
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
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

export async function DELETE() {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await resetAnalytics();
  return NextResponse.json({ ok: true, data });
}
