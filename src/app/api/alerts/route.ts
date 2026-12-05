import { connection, NextResponse } from "next/server";
import {
  alertsConfigSchema,
  maskAlertsConfig,
  readAlertsConfig,
  saveAlertsConfig,
} from "@/lib/alerts-store";
import { isCmsAuthenticated } from "@/lib/auth";
import { dispatchInboxAlert } from "@/lib/send-alert";

export async function GET() {
  await connection();
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cfg = await readAlertsConfig();
  return NextResponse.json({ config: maskAlertsConfig(cfg) }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const partialSchema = alertsConfigSchema.partial();
    const parsed = partialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid alert settings" }, { status: 400 });
    }
    const saved = await saveAlertsConfig(parsed.data);
    return NextResponse.json({ ok: true, config: maskAlertsConfig(saved) });
  } catch {
    return NextResponse.json({ error: "Failed to save alert settings" }, { status: 400 });
  }
}

export async function POST() {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await dispatchInboxAlert(
    {
      id: `test-${Date.now()}`,
      senderName: "Portfolio CMS Test",
      senderEmail: "noreply@mrvikash.in",
      subject: "Instant Inbox Email Alert Verification",
      message: "Your portfolio email alerts are working properly!",
      createdAt: new Date().toISOString(),
      read: false,
      starred: false,
    },
    { force: true },
  );
  const cfg = await readAlertsConfig();
  return NextResponse.json({ ok: result.sent, status: result.status, config: maskAlertsConfig(cfg) });
}
