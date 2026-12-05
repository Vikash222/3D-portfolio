import { after, connection, NextResponse } from "next/server";
import { trackAnalyticsEvent } from "@/lib/analytics-store";
import { isCmsAuthenticated } from "@/lib/auth";
import { dispatchInboxAlert } from "@/lib/send-alert";
import {
  addMessage,
  contactInputSchema,
  deleteMessage,
  markAllMessagesRead,
  readMessages,
  updateMessage,
} from "@/lib/messages-store";

export async function GET() {
  await connection();
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const messages = await readMessages();
  const unreadCount = messages.filter((m) => !m.read).length;
  return NextResponse.json({ messages, unreadCount }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = contactInputSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill out name, valid email, subject, and message." },
        { status: 400 },
      );
    }
    const created = await addMessage(parsed.data);
    after(async () => {
      await Promise.all([
        trackAnalyticsEvent("contact_submit"),
        dispatchInboxAlert(created),
      ]);
    });
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid message payload" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing message id" }, { status: 400 });
  }
  const messages = await deleteMessage(id);
  const unreadCount = messages.filter((m) => !m.read).length;
  return NextResponse.json({ ok: true, messages, unreadCount });
}
