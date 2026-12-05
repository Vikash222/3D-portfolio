import nodemailer from "nodemailer";
import {
  readAlertsConfig,
  saveAlertsConfig,
  type AlertsConfig,
} from "./alerts-store";
import type { InboxMessage } from "./messages-store";
import { readPortfolio } from "./portfolio-store";

export interface AlertDispatchResult {
  sent: boolean;
  status: string;
}

async function sendSmtpMail(params: {
  host: string;
  port: number;
  user: string;
  pass: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}) {
  const transport = nodemailer.createTransport({
    host: params.host,
    port: params.port,
    secure: params.port === 465,
    auth: { user: params.user, pass: params.pass },
    connectionTimeout: 6000,
    socketTimeout: 8000,
  });
  await transport.sendMail({
    from: `"Portfolio CMS" <${params.user}>`,
    to: params.to,
    ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "your configured email";
  const prefix = local.slice(0, 2);
  return `${prefix}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export async function sendPasswordResetOtpEmail(
  otp: string,
): Promise<{ sent: true; maskedEmail: string } | { sent: false; error: string }> {
  const [cfg, portfolio] = await Promise.all([readAlertsConfig(), readPortfolio()]);
  const host = process.env.SMTP_HOST?.trim() || cfg.smtpHost || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || cfg.smtpPort || 465;
  const user = process.env.SMTP_USER?.trim() || cfg.smtpUser || portfolio.profile.email;
  const pass = process.env.SMTP_PASS?.trim() || cfg.smtpPass || "";
  const recipient =
    process.env.CMS_RECOVERY_EMAIL?.trim() || cfg.recipientEmail || portfolio.profile.email;

  if (!user || !pass) {
    return {
      sent: false,
      error:
        "Gmail App Password (SMTP_PASS) is not configured yet. Add SMTP_PASS in Vercel Environment Variables or /admin → Inbox → Instant Alerts.",
    };
  }

  try {
    await sendSmtpMail({
      host,
      port,
      user,
      pass,
      to: recipient,
      subject: `[Portfolio CMS] Password Reset OTP: ${otp}`,
      text: `Your Portfolio CMS password reset OTP is: ${otp}\n\nThis code expires in 10 minutes and can be used once. If you did not request this, ignore this email.`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;line-height:1.5;color:#111">
          <h2 style="margin:0 0 8px">Portfolio CMS Password Reset</h2>
          <p style="margin:0 0 14px;color:#444">Use the 6-digit OTP below to reset your CMS password. It expires in <strong>10 minutes</strong>.</p>
          <div style="display:inline-block;padding:12px 22px;background:#08090D;color:#D4AF37;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:0.2em;border-radius:10px">${otp}</div>
          <p style="margin:14px 0 0;font-size:12px;color:#666">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    });
    return { sent: true, maskedEmail: maskEmailAddress(recipient) };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? `SMTP delivery failed: ${err.message}` : "SMTP delivery failed",
    };
  }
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
      const user = cfg.smtpUser || process.env.SMTP_USER || "";
      if (!cfg.smtpHost || !user || !pass) {
        status = "SMTP credentials incomplete (set SMTP host, user, and App Password)";
      } else {
        await sendSmtpMail({
          host: cfg.smtpHost,
          port: cfg.smtpPort,
          user,
          pass,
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
