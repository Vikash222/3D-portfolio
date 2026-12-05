import nodemailer from "nodemailer";
import {
  readAlertsConfig,
  saveAlertsConfig,
  type AlertsConfig,
} from "./alerts-store";
import type { InboxMessage } from "./messages-store";

export interface AlertDispatchResult {
  sent: boolean;
  status: string;
}

export async function dispatchInboxAlert(
  msg: InboxMessage,
  options?: { configPath?: string; overrideConfig?: AlertsConfig; force?: boolean },
): Promise<AlertDispatchResult> {
  const cfg = options?.overrideConfig ?? (await readAlertsConfig(options?.configPath));
  if (!cfg.enabled && !options?.force) {
    return { sent: false, status: "Alerts disabled" };
  }

  const recipient = cfg.recipientEmail || "emails.vikash@gmail.com";
  const subject = `[Portfolio Inbox] ${msg.subject} — from ${msg.senderName}`;
  const textBody = `New message on your portfolio\n\nFrom: ${msg.senderName} <${msg.senderEmail}>\nSubject: ${msg.subject}\nTime: ${msg.createdAt}\n\n${msg.message}\n`;
  const htmlBody = `
    <div style="font-family:sans-serif;max-width:560px;line-height:1.5;color:#111">
      <h2 style="margin:0 0 8px">New Portfolio Inbox Message</h2>
      <p style="margin:0 0 12px;color:#555"><strong>From:</strong> ${escapeHtml(msg.senderName)} (${escapeHtml(msg.senderEmail)})<br/><strong>Subject:</strong> ${escapeHtml(msg.subject)}</p>
      <div style="padding:14px;background:#f5f5f5;border-radius:8px;white-space:pre-wrap">${escapeHtml(msg.message)}</div>
    </div>
  `;

  let status = "Skipped";
  let sent = false;

  try {
    if (cfg.provider === "smtp") {
      const pass = cfg.smtpPass || process.env.SMTP_PASS || "";
      if (!cfg.smtpHost || !cfg.smtpUser || !pass) {
        status = "SMTP credentials incomplete (set SMTP host, user, and App Password)";
      } else {
        const transport = nodemailer.createTransport({
          host: cfg.smtpHost,
          port: cfg.smtpPort,
          secure: cfg.smtpPort === 465,
          auth: { user: cfg.smtpUser, pass },
          connectionTimeout: 6000,
          socketTimeout: 8000,
        });
        await transport.sendMail({
          from: `"Portfolio Inbox" <${cfg.smtpUser}>`,
          to: recipient,
          replyTo: msg.senderEmail,
          subject,
          text: textBody,
          html: htmlBody,
        });
        sent = true;
        status = `Delivered via SMTP to ${recipient}`;
      }
    } else if (cfg.provider === "resend") {
      const apiKey = cfg.resendApiKey || process.env.RESEND_API_KEY || "";
      if (!apiKey) {
        status = "Resend API key missing";
      } else {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: cfg.resendFrom || "Portfolio Inbox <onboarding@resend.dev>",
            to: [recipient],
            reply_to: msg.senderEmail,
            subject,
            text: textBody,
            html: htmlBody,
          }),
        });
        if (res.ok) {
          sent = true;
          status = `Delivered via Resend to ${recipient}`;
        } else {
          status = `Resend error (${res.status})`;
        }
      }
    } else if (cfg.provider === "webhook") {
      if (!cfg.webhookUrl) {
        status = "Webhook URL missing";
      } else {
        const res = await fetch(cfg.webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `New message from ${msg.senderName} (${msg.senderEmail}): ${msg.subject}\n${msg.message}`,
            content: `**New Portfolio Message** from **${msg.senderName}** (${msg.senderEmail})\n**Subject:** ${msg.subject}\n\n${msg.message}`,
            message: msg,
          }),
        });
        sent = res.ok;
        status = res.ok ? "Delivered to webhook" : `Webhook error (${res.status})`;
      }
    }
  } catch (err) {
    status = err instanceof Error ? `Failed: ${err.message}` : "Delivery failed";
  }

  if (!options?.overrideConfig) {
    await saveAlertsConfig(
      { lastStatus: status, lastAttemptAt: new Date().toISOString() },
      options?.configPath,
    );
  }
  return { sent, status };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
