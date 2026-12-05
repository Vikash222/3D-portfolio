import { connection, NextResponse } from "next/server";
import { requireCmsAuth } from "@/lib/auth";
import {
  getOrCreateVapidKeys,
  pushSubSchema,
  readPushSubscriptions,
  removePushSubscription,
  savePushSubscription,
  sendInboxPushNotifications,
} from "@/lib/push-store";

export async function GET() {
  await connection();
  const auth = await requireCmsAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const [vapid, subs] = await Promise.all([getOrCreateVapidKeys(), readPushSubscriptions()]);
  return NextResponse.json(
    { publicKey: vapid.publicKey, deviceCount: subs.length },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const body = (await request.json()) as { action?: string; subscription?: unknown };
    if (body.action === "ping") {
      const result = await sendInboxPushNotifications({
        title: "Vikash Kumar · Sample Inbox Alert",
        body: "From: Demo Visitor\nSubject: Push Alerts Active\nTap to open your Inbox.",
        tag: `vk-sample-${Date.now()}`,
        url: "/admin?tab=inbox",
      });
      return NextResponse.json({ ok: result.sent > 0, ...result });
    }

    const parsed = pushSubSchema.safeParse(body.subscription ?? body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid push subscription" }, { status: 400 });
    }
    const ua = request.headers.get("user-agent") ?? "";
    const deviceCount = await savePushSubscription(parsed.data, ua);
    return NextResponse.json({ ok: true, deviceCount });
  } catch {
    return NextResponse.json({ error: "Push update failed" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const url = new URL(request.url);
  const endpoint = url.searchParams.get("endpoint") ?? undefined;
  const all = url.searchParams.get("all") === "1";
  const deviceCount = await removePushSubscription(all ? undefined : endpoint);
  return NextResponse.json({ ok: true, deviceCount });
}
