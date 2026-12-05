import fs from "node:fs/promises";
import path from "node:path";
import type { Client } from "@libsql/client/http";
import { z } from "zod";
import { getKvJson, getTursoClient, isTursoEnabled, setKvJson } from "./turso";

export const alertsConfigSchema = z.object({
  enabled: z.boolean(),
  provider: z.enum(["smtp", "resend", "webhook"]),
  recipientEmail: z.string().trim().email().or(z.literal("")),
  smtpHost: z.string().trim(),
  smtpPort: z.number().int().min(1).max(65535),
  smtpUser: z.string().trim(),
  smtpPass: z.string(),
  resendApiKey: z.string(),
  resendFrom: z.string().trim(),
  webhookUrl: z.string().trim(),
  lastStatus: z.string(),
  lastAttemptAt: z.string(),
});

export type AlertsConfig = z.infer<typeof alertsConfigSchema>;

export interface MaskedAlertsConfig extends AlertsConfig {
  hasSmtpPass: boolean;
  hasResendApiKey: boolean;
}

export const DEFAULT_ALERTS_CONFIG: AlertsConfig = {
  enabled: false,
  provider: "smtp",
  recipientEmail: "emails.vikash@gmail.com",
  smtpHost: "smtp.gmail.com",
  smtpPort: 465,
  smtpUser: "emails.vikash@gmail.com",
  smtpPass: "",
  resendApiKey: "",
  resendFrom: "Portfolio Inbox <onboarding@resend.dev>",
  webhookUrl: "",
  lastStatus: "Not configured yet",
  lastAttemptAt: "",
};

const DEFAULT_ALERTS_PATH = path.join(process.cwd(), "data", "alerts.json");
const KV_KEY = "alerts";

export async function readAlertsConfig(filePath?: string, db?: Client): Promise<AlertsConfig> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    const raw = await getKvJson<unknown>(KV_KEY, client);
    if (raw) {
      const parsed = alertsConfigSchema.safeParse(raw);
      if (parsed.success) return parsed.data;
    }
    return { ...DEFAULT_ALERTS_CONFIG };
  }

  const target = filePath ?? DEFAULT_ALERTS_PATH;
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ target, "utf8");
    const parsed = alertsConfigSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Return defaults before first save
  }
  return { ...DEFAULT_ALERTS_CONFIG };
}

export async function saveAlertsConfig(
  incoming: Partial<AlertsConfig>,
  filePath?: string,
  db?: Client,
): Promise<AlertsConfig> {
  const existing = await readAlertsConfig(filePath, db);
  const merged = alertsConfigSchema.parse({
    ...existing,
    ...incoming,
    smtpPass: incoming.smtpPass ? incoming.smtpPass : existing.smtpPass,
    resendApiKey: incoming.resendApiKey ? incoming.resendApiKey : existing.resendApiKey,
  });

  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await setKvJson(KV_KEY, merged, client);
    return merged;
  }

  const target = filePath ?? DEFAULT_ALERTS_PATH;
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(merged, null, 2), "utf8");
  await fs.rename(tmp, target);
  return merged;
}

export function maskAlertsConfig(cfg: AlertsConfig): MaskedAlertsConfig {
  return {
    ...cfg,
    smtpPass: "",
    resendApiKey: "",
    hasSmtpPass: Boolean(cfg.smtpPass || process.env.SMTP_PASS),
    hasResendApiKey: Boolean(cfg.resendApiKey || process.env.RESEND_API_KEY),
  };
}
