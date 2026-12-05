import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createClient } from "@libsql/client";
import {
  maskAlertsConfig,
  readAlertsConfig,
  saveAlertsConfig,
} from "../src/lib/alerts-store";
import {
  readAnalytics,
  resetAnalytics,
  trackAnalyticsEvent,
} from "../src/lib/analytics-store";
import {
  readMediaFromTurso,
  saveMediaToTurso,
} from "../src/lib/media-store";
import {
  addMessage,
  contactInputSchema,
  deleteMessage,
  markAllMessagesRead,
  readMessages,
  updateMessage,
} from "../src/lib/messages-store";
import {
  createSessionToken,
  isCmsConfigured,
  isSameOrigin,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/auth";
import { answerAudioAsVikash, generateGroundedReply } from "../src/lib/assistant-engine";
import {
  clearPasswordResetOtp,
  createPasswordResetOtp,
  readPasswordOverride,
  savePasswordOverride,
  verifyAndConsumeOtp,
  verifyScryptPassword,
} from "../src/lib/auth-store";
import { checkRateLimit, clearRateLimit } from "../src/lib/rate-limit";
import { maskEmailAddress } from "../src/lib/send-alert";
import { DEFAULT_PORTFOLIO } from "../src/lib/default-portfolio";
import { portfolioSchema } from "../src/lib/portfolio-schema";
import { readPortfolio, resetPortfolio, savePortfolio } from "../src/lib/portfolio-store";
import { resolveThemeTokens } from "../src/lib/themes";
import { normalizeExternalUrl } from "../src/lib/url";

test("DEFAULT_PORTFOLIO matches strict schema and PDF dataset", () => {
  const parsed = portfolioSchema.safeParse(DEFAULT_PORTFOLIO);
  assert.equal(parsed.success, true);
  assert.equal(DEFAULT_PORTFOLIO.projects.length, 9);
  assert.equal(DEFAULT_PORTFOLIO.skills.length, 5);
  assert.equal(DEFAULT_PORTFOLIO.achievements.length, 4);
  assert.equal(DEFAULT_PORTFOLIO.profile.email, "emails.vikash@gmail.com");
  assert.equal(DEFAULT_PORTFOLIO.profile.logoUrl, "/images/vikash-closeup.jpg");

  const profileWithoutLogo: Partial<typeof DEFAULT_PORTFOLIO.profile> = {
    ...DEFAULT_PORTFOLIO.profile,
  };
  delete profileWithoutLogo.logoUrl;
  const legacyParsed = portfolioSchema.safeParse({
    ...DEFAULT_PORTFOLIO,
    profile: profileWithoutLogo,
  });
  assert.equal(legacyParsed.success, true);
  assert.equal(legacyParsed.data?.profile.logoUrl, "/images/vikash-closeup.jpg");
  assert.equal(legacyParsed.data?.seo.title, DEFAULT_PORTFOLIO.seo.title);
  assert.equal(legacyParsed.data?.seo.googleVerificationCode, "");
  assert.equal(legacyParsed.data?.sections.showWelcomeLoader, true);
  assert.equal(legacyParsed.data?.sections.showAiAssistant, true);
  assert.deepEqual(legacyParsed.data?.referrals, []);
});

test("resolveThemeTokens handles presets and custom hex overrides", () => {
  const gold = resolveThemeTokens("obsidian-gold");
  assert.equal(gold.accent, "#D4AF37");
  assert.equal(gold.isDark, true);

  const ivory = resolveThemeTokens("ivory-bronze", "#C2410C");
  assert.equal(ivory.isDark, false);
  assert.equal(ivory.accent, "#C2410C");

  const fallback = resolveThemeTokens("royal-amber", "not-a-hex");
  assert.equal(fallback.accent, "#F59E0B");
});

test("normalizeExternalUrl adds https scheme and blocks dangerous schemes", () => {
  assert.equal(normalizeExternalUrl("linkedin.com/in/vikash"), "https://linkedin.com/in/vikash");
  assert.equal(normalizeExternalUrl("https://linkedin.com/in/vikash"), "https://linkedin.com/in/vikash");
  assert.equal(normalizeExternalUrl("javascript:alert(1)"), "");
  assert.equal(normalizeExternalUrl("data:text/html,<script>"), "");
  assert.equal(normalizeExternalUrl("  "), "");
});

test("CMS auth verifies passwords and signed session tokens", () => {
  assert.equal(verifyPassword("Vikash@2026"), true);
  assert.equal(verifyPassword("wrong-pass"), false);

  const now = 1_700_000_000_000;
  const token = createSessionToken(now);
  assert.equal(verifySessionToken(token, now + 1000), true);
  assert.equal(verifySessionToken(`${token}tampered`, now + 1000), false);
  assert.equal(verifySessionToken(token, now + 1000 * 60 * 60 * 24 * 8), false);

  const sameOriginReq = new Request("https://mrvikash.in/api/portfolio", {
    headers: { host: "mrvikash.in", origin: "https://mrvikash.in" },
  });
  const crossOriginReq = new Request("https://mrvikash.in/api/portfolio", {
    headers: { host: "mrvikash.in", origin: "https://evil.example" },
  });
  assert.equal(isSameOrigin(sameOriginReq), true);
  assert.equal(isSameOrigin(crossOriginReq), false);

  const prevEnv = { ...process.env };
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.CMS_PASSWORD;
    delete process.env.CMS_SECRET;
    assert.equal(isCmsConfigured(), false);
    assert.equal(verifyPassword("Vikash@2026"), false);
  } finally {
    process.env = prevEnv;
  }
});

test("rate limiter blocks brute-force bursts and resets cleanly in Turso & memory", async () => {
  const now = 1_700_000_000_000;
  for (let i = 0; i < 3; i++) {
    const r = await checkRateLimit("test-mem", 3, 60_000, { now, memoryOnly: true });
    assert.equal(r.allowed, true);
  }
  const blocked = await checkRateLimit("test-mem", 3, 60_000, { now, memoryOnly: true });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec, 60);
  await clearRateLimit("test-mem", { memoryOnly: true });
  const afterClear = await checkRateLimit("test-mem", 3, 60_000, { now, memoryOnly: true });
  assert.equal(afterClear.allowed, true);

  const db = createClient({ url: ":memory:" });
  try {
    await checkRateLimit("auth:1.2.3.4", 2, 10_000, { now, db });
    await checkRateLimit("auth:1.2.3.4", 2, 10_000, { now, db });
    const dbBlocked = await checkRateLimit("auth:1.2.3.4", 2, 10_000, { now, db });
    assert.equal(dbBlocked.allowed, false);
    await clearRateLimit("auth:1.2.3.4", { db });
    const dbReset = await checkRateLimit("auth:1.2.3.4", 2, 10_000, { now, db });
    assert.equal(dbReset.allowed, true);
  } finally {
    db.close();
  }
});

test("portfolio store persists edits and resets to PDF defaults", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vk-cms-"));
  const filePath = path.join(tmpDir, "portfolio.json");
  try {
    const initial = await readPortfolio(filePath);
    assert.equal(initial.profile.name, "Vikash Kumar");

    const updated = await savePortfolio(
      {
        ...initial,
        theme: { ...initial.theme, presetId: "royal-amber" },
        profile: { ...initial.profile, location: "Chandigarh, India" },
      },
      filePath,
    );
    assert.equal(updated.theme.presetId, "royal-amber");

    const reloaded = await readPortfolio(filePath);
    assert.equal(reloaded.profile.location, "Chandigarh, India");

    const reset = await resetPortfolio(filePath);
    assert.equal(reset.profile.location, "Kapurthala, Punjab");
    assert.equal(reset.theme.presetId, "obsidian-gold");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test("analytics store tracks views, downloads, project clicks, and resets", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vk-analytics-"));
  const filePath = path.join(tmpDir, "analytics.json");
  try {
    let data = await readAnalytics(filePath);
    assert.equal(data.pageViews, 0);

    await trackAnalyticsEvent("view", filePath, "2026-12-05");
    await trackAnalyticsEvent("resume_download", filePath, "2026-12-05");
    await trackAnalyticsEvent("project_click", filePath, "2026-12-05");
    data = await trackAnalyticsEvent("contact_submit", filePath, "2026-12-05");

    assert.equal(data.pageViews, 1);
    assert.equal(data.resumeDownloads, 1);
    assert.equal(data.projectClicks, 1);
    assert.equal(data.contactSubmits, 1);
    assert.deepEqual(data.daily["2026-12-05"], { views: 1, downloads: 1 });

    data = await resetAnalytics(filePath);
    assert.equal(data.pageViews, 0);
    assert.equal(data.resumeDownloads, 0);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test("alerts store preserves existing secrets and masks public DTO", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vk-alerts-"));
  const filePath = path.join(tmpDir, "alerts.json");
  try {
    await saveAlertsConfig(
      { enabled: true, provider: "smtp", smtpPass: "app-secret-123", recipientEmail: "emails.vikash@gmail.com" },
      filePath,
    );
    const updated = await saveAlertsConfig({ enabled: false, smtpPass: "" }, filePath);
    assert.equal(updated.smtpPass, "app-secret-123");

    const loaded = await readAlertsConfig(filePath);
    const masked = maskAlertsConfig(loaded);
    assert.equal(masked.smtpPass, "");
    assert.equal(masked.hasSmtpPass, true);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test("Turso SQLite backend stores portfolio, inbox, analytics, alerts, and media", async () => {
  const db = createClient({ url: ":memory:" });
  try {
    const seeded = await readPortfolio(undefined, db);
    assert.equal(seeded.profile.name, "Vikash Kumar");

    const updated = await savePortfolio(
      { ...seeded, profile: { ...seeded.profile, location: "Mohali, Punjab" } },
      undefined,
      db,
    );
    assert.equal(updated.profile.location, "Mohali, Punjab");
    const reloaded = await readPortfolio(undefined, db);
    assert.equal(reloaded.profile.location, "Mohali, Punjab");

    const msg = await addMessage(
      { senderName: "Riya", senderEmail: "riya@example.com", subject: "Offer", message: "Let's connect" },
      undefined,
      db,
    );
    let msgs = await readMessages(undefined, db);
    assert.equal(msgs.length, 1);
    msgs = await updateMessage(msg.id, { read: true, starred: true }, undefined, db);
    assert.equal(msgs[0]?.starred, true);
    msgs = await deleteMessage(msg.id, undefined, db);
    assert.equal(msgs.length, 0);

    const an = await trackAnalyticsEvent("view", undefined, "2026-12-05", db);
    assert.equal(an.pageViews, 1);

    await saveAlertsConfig({ enabled: true, smtpPass: "turso-pass" }, undefined, db);
    const al = await readAlertsConfig(undefined, db);
    assert.equal(al.smtpPass, "turso-pass");

    const rawBytes = Buffer.from("hello-image-bytes");
    await saveMediaToTurso(
      { id: "m-1", filename: "avatar.png", contentType: "image/png", buffer: rawBytes },
      db,
    );
    const media = await readMediaFromTurso("m-1", db);
    assert.equal(media?.filename, "avatar.png");
    assert.equal(media?.buffer.toString("utf8"), "hello-image-bytes");
  } finally {
    db.close();
  }
});

test("inbox store adds, marks read/starred, marks all read, and deletes messages", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vk-inbox-"));
  const filePath = path.join(tmpDir, "messages.json");
  try {
    assert.equal(contactInputSchema.safeParse({ senderName: "", senderEmail: "bad", subject: "Hi", message: "Test" }).success, false);

    const m1 = await addMessage(
      { senderName: "Aarav", senderEmail: "aarav@example.com", subject: "SWE Role", message: "Interested in hiring you." },
      filePath,
    );
    const m2 = await addMessage(
      { senderName: "Priya", senderEmail: "priya@example.com", subject: "AI Project", message: "Let's collaborate." },
      filePath,
    );
    assert.equal(m1.read, false);
    let list = await readMessages(filePath);
    assert.equal(list.length, 2);

    list = await updateMessage(m1.id, { read: true, starred: true }, filePath);
    assert.equal(list.find((m) => m.id === m1.id)?.starred, true);
    assert.equal(list.find((m) => m.id === m2.id)?.read, false);

    list = await markAllMessagesRead(filePath);
    assert.equal(list.every((m) => m.read), true);

    list = await deleteMessage(m1.id, filePath);
    assert.equal(list.length, 1);
    assert.equal(list[0]?.id, m2.id);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test("OTP reset store verifies single-use codes, expires, locks after 5 tries, and invalidates old sessions", async () => {
  assert.equal(maskEmailAddress("emails.vikash@gmail.com"), "em***********@gmail.com");

  const db = createClient({ url: ":memory:" });
  try {
    const now = 1_700_000_000_000;
    const otp = await createPasswordResetOtp(undefined, db, now);
    assert.match(otp, /^\d{6}$/);

    const wrong = await verifyAndConsumeOtp("000000", undefined, db, now + 1000);
    assert.equal(wrong.ok, false);

    const valid = await verifyAndConsumeOtp(otp, undefined, db, now + 2000);
    assert.equal(valid.ok, true);

    const reused = await verifyAndConsumeOtp(otp, undefined, db, now + 3000);
    assert.equal(reused.ok, false);

    const expiredOtp = await createPasswordResetOtp(undefined, db, now);
    const expiredRes = await verifyAndConsumeOtp(expiredOtp, undefined, db, now + 11 * 60 * 1000);
    assert.equal(expiredRes.ok, false);

    const lockOtp = await createPasswordResetOtp(undefined, db, now);
    for (let i = 0; i < 5; i++) {
      await verifyAndConsumeOtp("999999", undefined, db, now + 1000);
    }
    const lockedRes = await verifyAndConsumeOtp(lockOtp, undefined, db, now + 2000);
    assert.equal(lockedRes.ok, false);

    const oldToken = createSessionToken(now, "env");
    const rec = await savePasswordOverride("MyNewStrongPass#2026", undefined, db, "2026-12-06T00:00:00Z");
    const loaded = await readPasswordOverride(undefined, db);
    assert.ok(loaded);
    assert.equal(verifyScryptPassword("MyNewStrongPass#2026", loaded), true);
    assert.equal(verifyScryptPassword("WrongPass", loaded), false);
    assert.equal(verifySessionToken(oldToken, now + 1000, rec.updatedAt), false);
    const freshToken = createSessionToken(now, rec.updatedAt);
    assert.equal(verifySessionToken(freshToken, now + 1000, rec.updatedAt), true);

    await clearPasswordResetOtp(undefined, db);
  } finally {
    db.close();
  }
});

test("grounded AI assistant answers project, skill, contact, and voice nav queries", () => {
  const proj = generateGroundedReply("Tell me about Hostel Kavach", DEFAULT_PORTFOLIO);
  assert.match(proj.reply, /Hostel Kavach/i);
  assert.match(proj.reply, /Flutter/i);

  const nav = generateGroundedReply("open resume", DEFAULT_PORTFOLIO);
  assert.equal(nav.action?.type, "route");
  assert.equal(nav.action?.target, "/resume");

  const skills = generateGroundedReply("What is your tech stack?", DEFAULT_PORTFOLIO);
  assert.match(skills.reply, /Python|React/i);
  assert.equal(skills.action?.target, "#skills");

  const hire = generateGroundedReply("Are you open for internships?", DEFAULT_PORTFOLIO);
  assert.equal(hire.action?.target, "#contact");

  const hinglish = generateGroundedReply("Hostel Kavach ke baare me batao", DEFAULT_PORTFOLIO);
  assert.match(hinglish.reply, /Hostel Kavach/i);
  assert.match(hinglish.reply, /maine|mera/i);

  const smallTalk = generateGroundedReply("kaise ho tum ??", DEFAULT_PORTFOLIO);
  assert.match(smallTalk.reply, /badhiya/i);
});

test("microphone policy allows self origin and audio fallback handles missing API key", async () => {
  const nextConfigText = await fs.readFile(path.join(process.cwd(), "next.config.ts"), "utf8");
  assert.match(nextConfigText, /microphone=\(self\)/);

  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const res = await answerAudioAsVikash("AAAA", "audio/webm;codecs=opus", DEFAULT_PORTFOLIO);
    assert.equal(res.engine, "portfolio-ai");
    assert.match(res.reply, /GEMINI_API_KEY|speech/i);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});
