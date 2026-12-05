import crypto from "node:crypto";
import { cookies } from "next/headers";
import { readPasswordOverride, verifyScryptPassword } from "./auth-store";

export const SESSION_COOKIE = "vk_cms_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export function isCmsConfigured(): boolean {
  if (process.env.NODE_ENV === "production") {
    return Boolean(process.env.CMS_PASSWORD?.trim() && process.env.CMS_SECRET?.trim());
  }
  return true;
}

function getPassword(): string | null {
  const configured = process.env.CMS_PASSWORD?.trim();
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? null : "Vikash@2026";
}

function getSecret(): string | null {
  const secret = process.env.CMS_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") return null;
  const pw = getPassword() || "dev";
  return `vk-cms-dev-${pw}-signing-key`;
}

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

export function verifyPassword(input: string): boolean {
  const target = getPassword();
  if (!target || !input) return false;
  return crypto.timingSafeEqual(sha256(input), sha256(target));
}

export async function verifyCmsPassword(input: string): Promise<boolean> {
  if (!input) return false;
  const override = await readPasswordOverride();
  if (override) {
    return verifyScryptPassword(input, override);
  }
  return verifyPassword(input);
}

export function createSessionToken(now = Date.now(), passwordVersion = "env"): string {
  const secret = getSecret();
  if (!secret) {
    throw new Error("CMS_SECRET is required in production");
  }
  const payload = Buffer.from(
    JSON.stringify({ iss: "vk-cms", role: "admin", pv: passwordVersion, exp: now + SESSION_TTL_MS }),
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
  now = Date.now(),
  expectedPasswordVersion?: string,
): boolean {
  const secret = getSecret();
  if (!secret || !token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      iss?: string;
      role?: string;
      pv?: string;
      exp?: number;
    };
    if (
      parsed.iss !== "vk-cms" ||
      parsed.role !== "admin" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= now
    ) {
      return false;
    }
    if (expectedPasswordVersion !== undefined && (parsed.pv ?? "env") !== expectedPasswordVersion) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function isCmsAuthenticated(): Promise<boolean> {
  if (!isCmsConfigured()) return false;
  const store = await cookies();
  const override = await readPasswordOverride();
  return verifySessionToken(
    store.get(SESSION_COOKIE)?.value,
    Date.now(),
    override?.updatedAt ?? "env",
  );
}

export async function requireCmsAuth(
  request?: Request,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!isCmsConfigured()) {
    return { ok: false, status: 503, error: "CMS credentials are not configured." };
  }
  if (request && !isSameOrigin(request)) {
    return { ok: false, status: 403, error: "Forbidden cross-origin request." };
  }
  if (!(await isCmsAuthenticated())) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}
