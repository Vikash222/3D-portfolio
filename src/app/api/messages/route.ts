import { after, connection, NextResponse } from "next/server";
import { trackAnalyticsEvent } from "@/lib/analytics-store";
import { requireCmsAuth } from "@/lib/auth";
import {
  addMessage,
  contactInputSchema,
  deleteMessage,
  markAllMessagesRead,
  readMessages,
  updateMessage,
} from "@/lib/messages-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendInboxPushNotifications } from "@/lib/push-store";
import { dispatchInboxAlert } from "@/lib/send-alert";
import { reportSystemAlert } from "@/lib/system-alerts";

export async function GET() {
  await connection();
  const auth = await requireCmsAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const messages = await readMessages();
  const unreadCount = messages.filter((m) => !m.read).length;
  return NextResponse.json({ messages, unreadCount }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = await checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Try again in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid message payload" }, { status: 400 });
  }
  const parsed = contactInputSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill out name, valid email, subject, and message." },
      { status: 400 },
    );
  }
  try {
    const created = await addMessage(parsed.data);
    after(async () => {
      await Promise.all([
        trackAnalyticsEvent("contact_submit"),
        dispatchInboxAlert(created),
        sendInboxPushNotifications({
          title: `${created.senderName} · New Message`,
          body: `${created.subject}\n${created.message.replace(/\s+/g, " ").slice(0, 120)}`,
          tag: `vk-msg-${created.id}`,
          url: "/admin?tab=inbox",
        }),
      ]);
    });
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    await reportSystemAlert("Inbox DB Failure", err, "POST /api/messages");
    return NextResponse.json({ error: "Unable to save message right now" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      read?: boolean;
      starred?: boolean;
      action?: string;
    };
    const messages =
      body.action === "markAllRead"
        ? await markAllMessagesRead()
        : body.id
          ? await updateMessage(body.id, {
              ...(typeof body.read === "boolean" ? { read: body.read } : {}),
              ...(typeof body.starred === "boolean" ? { starred: body.starred } : {}),
            })
          : null;
    if (!messages) {
      return NextResponse.json({ error: "Missing message id or action" }, { status: 400 });
    }
    const unreadCount = messages.filter((m) => !m.read).length;
    return NextResponse.json({ ok: true, messages, unreadCount });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing message id" }, { status: 400 });
  }
  const messages = await deleteMessage(id);
  const unreadCount = messages.filter((m) => !m.read).length;
  return NextResponse.json({ ok: true, messages, unreadCount });
}
