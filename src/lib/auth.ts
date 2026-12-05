import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "vk_cms_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function getPassword(): string {
  return process.env.CMS_PASSWORD || "Vikash@2026";
}

function getSecret(): string {
  return process.env.CMS_SECRET || `vk-cms-${getPassword()}-signing-key`;
}

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

export function verifyPassword(input: string): boolean {
  return crypto.timingSafeEqual(sha256(input), sha256(getPassword()));
}

export function createSessionToken(now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp: now + SESSION_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
    return typeof parsed.exp === "number" && parsed.exp > now;
  } catch {
    return false;
  }
}

export async function isCmsAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}
