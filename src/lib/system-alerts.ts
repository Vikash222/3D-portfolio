import { DEFAULT_ALERTS_CONFIG } from "./alerts-store";
import { sendInboxPushNotifications } from "./push-store";
import { dispatchInboxAlert } from "./send-alert";
import { getTursoClient, isTursoEnabled } from "./turso";

const ALERT_COOLDOWN_MS = 10 * 60 * 1000;
const recentAlerts = new Map<string, number>();

function errorToText(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown runtime error";
  }
}

export async function reportSystemAlert(
  source: string,
  err: unknown,
  context = "",
): Promise<{ alerted: boolean; reason?: string }> {
  const key = source.trim().toLowerCase() || "runtime";
  const now = Date.now();
  const lastSent = recentAlerts.get(key) ?? 0;
  if (now - lastSent < ALERT_COOLDOWN_MS) {
    return { alerted: false, reason: "cooldown" };
  }
  recentAlerts.set(key, now);

  const rawMsg = errorToText(err).replace(/\s+/g, " ").trim().slice(0, 260);
  const detail = context ? `${context} — ${rawMsg}` : rawMsg;

  const jobs: Promise<unknown>[] = [
    sendInboxPushNotifications({
      title: `Site Alert · ${source}`,
      body: detail.slice(0, 150),
      tag: `vk-alert-${key}`,
      url: "/admin?tab=inbox",
    }),
  ];

  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpUser = process.env.SMTP_USER?.trim() || "emails.vikash@gmail.com";
  const recoveryEmail = process.env.CMS_RECOVERY_EMAIL?.trim() || smtpUser;

  if (smtpPass) {
    jobs.push(
      dispatchInboxAlert(
        {
          id: `sys-${now}`,
          senderName: "Portfolio Watchdog",
          senderEmail: smtpUser,
          subject: `[SITE ALERT] ${source}`,
          message: `Detected at ${new Date(now).toISOString()}\nSource: ${source}\n\n${detail}`,
          createdAt: new Date(now).toISOString(),
          read: false,
          starred: true,
        },
        {
          force: true,
          overrideConfig: {
            ...DEFAULT_ALERTS_CONFIG,
            enabled: true,
            provider: "smtp",
            recipientEmail: recoveryEmail,
            smtpUser,
            smtpPass,
          },
        },
      ),
    );
  }

  await Promise.allSettled(jobs);
  return { alerted: true };
}

export async function checkDatabaseHealth(): Promise<{
  status: "ok" | "local-json" | "error";
  latencyMs: number;
  error?: string;
}> {
  if (!isTursoEnabled()) {
    return { status: "local-json", latencyMs: 0 };
  }
  const started = Date.now();
  try {
    const client = getTursoClient();
    await Promise.race([
      client.execute("SELECT 1"),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Turso ping timeout (3.5s)")), 3500)),
    ]);
    return { status: "ok", latencyMs: Date.now() - started };
  } catch (err) {
    return {
      status: "error",
      latencyMs: Date.now() - started,
      error: errorToText(err),
    };
  }
}
