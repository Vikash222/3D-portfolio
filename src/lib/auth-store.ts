import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Client } from "@libsql/client/http";
import { z } from "zod";
import { getKvJson, getTursoClient, isTursoEnabled, setKvJson } from "./turso";

const passwordRecordSchema = z.object({
  salt: z.string().min(1),
  hash: z.string().min(1),
  updatedAt: z.string().min(1),
});

const otpRecordSchema = z.object({
  salt: z.string().min(1),
  otpHash: z.string().min(1),
  expiresAt: z.number(),
  attempts: z.number().int().nonnegative(),
  createdAt: z.string().min(1),
});

const localAuthFileSchema = z.object({
  password: passwordRecordSchema.nullable().optional(),
  otp: otpRecordSchema.nullable().optional(),
});

export type PasswordRecord = z.infer<typeof passwordRecordSchema>;
export type OtpRecord = z.infer<typeof otpRecordSchema>;

const DEFAULT_AUTH_PATH = path.join(process.cwd(), "data", "cms-auth.json");
const PW_KV_KEY = "cms_password_hash";
const OTP_KV_KEY = "cms_otp";
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function scryptHash(secret: string, salt: string): Buffer {
  return crypto.scryptSync(secret, salt, 64);
}

async function readLocalAuthFile(filePath = DEFAULT_AUTH_PATH) {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, "utf8");
    const parsed = localAuthFileSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Missing or unreadable auth file
  }
  return {};
}

async function writeLocalAuthFile(
  data: z.infer<typeof localAuthFileSchema>,
  filePath = DEFAULT_AUTH_PATH,
): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, filePath);
}

export async function readPasswordOverride(
  filePath?: string,
  db?: Client,
): Promise<PasswordRecord | null> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    const raw = await getKvJson<unknown>(PW_KV_KEY, client);
    const parsed = passwordRecordSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  }
  const file = await readLocalAuthFile(filePath);
  return file.password ?? null;
}

export async function savePasswordOverride(
  newPassword: string,
  filePath?: string,
  db?: Client,
  nowIso = new Date().toISOString(),
): Promise<PasswordRecord> {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = scryptHash(newPassword, salt).toString("hex");
  const record: PasswordRecord = { salt, hash, updatedAt: nowIso };

  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await setKvJson(PW_KV_KEY, record, client);
    return record;
  }
  const existing = await readLocalAuthFile(filePath);
  await writeLocalAuthFile({ ...existing, password: record }, filePath);
  return record;
}

export function verifyScryptPassword(input: string, record: PasswordRecord): boolean {
  if (!input) return false;
  const actual = scryptHash(input, record.salt);
  const expected = Buffer.from(record.hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

async function readOtpRecord(filePath?: string, db?: Client): Promise<OtpRecord | null> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    const raw = await getKvJson<unknown>(OTP_KV_KEY, client);
    const parsed = otpRecordSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  }
  const file = await readLocalAuthFile(filePath);
  return file.otp ?? null;
}

async function writeOtpRecord(
  record: OtpRecord | null,
  filePath?: string,
  db?: Client,
): Promise<void> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await setKvJson(OTP_KV_KEY, record, client);
    return;
  }
  const existing = await readLocalAuthFile(filePath);
  await writeLocalAuthFile({ ...existing, otp: record }, filePath);
}

export async function createPasswordResetOtp(
  filePath?: string,
  db?: Client,
  now = Date.now(),
): Promise<string> {
  const code = String(crypto.randomInt(100_000, 1_000_000));
  const salt = crypto.randomBytes(16).toString("hex");
  const otpHash = scryptHash(code, salt).toString("hex");
  await writeOtpRecord(
    {
      salt,
      otpHash,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      createdAt: new Date(now).toISOString(),
    },
    filePath,
    db,
  );
  return code;
}

export async function clearPasswordResetOtp(filePath?: string, db?: Client): Promise<void> {
  await writeOtpRecord(null, filePath, db);
}

export async function verifyAndConsumeOtp(
  code: string,
  filePath?: string,
  db?: Client,
  now = Date.now(),
): Promise<{ ok: true } | { ok: false; error: string }> {
  const record = await readOtpRecord(filePath, db);
  if (!record) {
    return { ok: false, error: "No active OTP. Please request a new code." };
  }
  if (record.expiresAt <= now) {
    await writeOtpRecord(null, filePath, db);
    return { ok: false, error: "OTP has expired. Please request a new code." };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await writeOtpRecord(null, filePath, db);
    return { ok: false, error: "Too many wrong OTP attempts. Request a new code." };
  }
  const actual = scryptHash(code, record.salt);
  const expected = Buffer.from(record.otpHash, "hex");
  const matched = actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  if (!matched) {
    const nextAttempts = record.attempts + 1;
    await writeOtpRecord(
      nextAttempts >= OTP_MAX_ATTEMPTS ? null : { ...record, attempts: nextAttempts },
      filePath,
      db,
    );
    return { ok: false, error: "Invalid OTP code." };
  }
  await writeOtpRecord(null, filePath, db);
  return { ok: true };
}
