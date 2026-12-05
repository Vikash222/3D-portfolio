import type { Client } from "@libsql/client/http";
import { ensureTursoSchema, getTursoClient, isTursoEnabled } from "./turso";

interface Bucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options?: { now?: number; db?: Client; memoryOnly?: boolean },
): Promise<RateLimitResult> {
  const now = options?.now ?? Date.now();

  if (!options?.memoryOnly && (options?.db || isTursoEnabled())) {
    const client = options?.db ?? getTursoClient();
    await ensureTursoSchema(client);
    const res = await client.execute({
      sql: "SELECT count, reset_at FROM rate_limits WHERE key = ? LIMIT 1",
      args: [key],
    });
    const row = res.rows[0];
    const currentReset = row ? Number(row.reset_at) : 0;
    const currentCount = row && currentReset > now ? Number(row.count) : 0;
    if (currentCount >= limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.max(1, Math.ceil((currentReset - now) / 1000)),
      };
    }
    const nextCount = currentCount + 1;
    const nextReset = currentReset > now ? currentReset : now + windowMs;
    await client.execute({
      sql: `INSERT INTO rate_limits (key, count, reset_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET count = excluded.count, reset_at = excluded.reset_at`,
      args: [key, nextCount, nextReset],
    });
    return {
      allowed: true,
      remaining: Math.max(0, limit - nextCount),
      retryAfterSec: 0,
    };
  }

  const entry = memoryBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  entry.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - entry.count), retryAfterSec: 0 };
}

export async function clearRateLimit(
  key: string,
  options?: { db?: Client; memoryOnly?: boolean },
): Promise<void> {
  memoryBuckets.delete(key);
  if (!options?.memoryOnly && (options?.db || isTursoEnabled())) {
    const client = options?.db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute({ sql: "DELETE FROM rate_limits WHERE key = ?", args: [key] });
  }
}
