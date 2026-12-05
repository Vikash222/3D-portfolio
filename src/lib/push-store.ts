import fs from "node:fs/promises";
import path from "node:path";
import type { Client, Row } from "@libsql/client/http";
import { generateVAPIDKeys, sendNotification, setVapidDetails } from "web-push";
import { z } from "zod";
import { ensureTursoSchema, getKvJson, getTursoClient, isTursoEnabled, setKvJson } from "./turso";

export const pushSubSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(8).max(512),
    auth: z.string().min(4).max(256),
  }),
});

export interface StoredPushSub {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
  createdAt: string;
}

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

const VAPID_KV_KEY = "web_push_vapid";
const DEFAULT_VAPID_PATH = path.join(process.cwd(), "data", "push-config.json");
const DEFAULT_SUBS_PATH = path.join(process.cwd(), "data", "push-subs.json");

let warmVapidCache: VapidKeys | null = null;
let warmSubsCache: StoredPushSub[] = [];

async function readJsonFile<T>(target: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ target, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonFile(target: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tempPath = `${target}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempPath, target);
}

export async function getOrCreateVapidKeys(db?: Client): Promise<VapidKeys> {
  const envPub = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPub && envPriv) return { publicKey: envPub, privateKey: envPriv };

  if (db || isTursoEnabled()) {
    const client = db ?? getTursoClient();
    const existing = await getKvJson<VapidKeys>(VAPID_KV_KEY, client);
    if (existing?.publicKey && existing?.privateKey) {
      warmVapidCache = existing;
      return existing;
    }
    const generated = generateVAPIDKeys();
    await setKvJson(VAPID_KV_KEY, generated, client);
    warmVapidCache = generated;
    return generated;
  }

  const existingLocal = await readJsonFile<VapidKeys | null>(DEFAULT_VAPID_PATH, null);
  if (existingLocal?.publicKey && existingLocal?.privateKey) {
    warmVapidCache = existingLocal;
    return existingLocal;
  }
  const generated = generateVAPIDKeys();
  await writeJsonFile(DEFAULT_VAPID_PATH, generated);
  warmVapidCache = generated;
  return generated;
}

function mapSubRow(row: Row): StoredPushSub {
  return {
    endpoint: String(row.endpoint),
    p256dh: String(row.p256dh),
    auth: String(row.auth),
    userAgent: String(row.user_agent ?? ""),
    createdAt: String(row.created_at),
  };
}

export async function readPushSubscriptions(db?: Client): Promise<StoredPushSub[]> {
  if (db || isTursoEnabled()) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    const res = await client.execute(
      "SELECT endpoint, p256dh, auth, user_agent, created_at FROM push_subscriptions ORDER BY created_at DESC",
    );
    const rows = res.rows.map(mapSubRow);
    warmSubsCache = rows;
    return rows;
  }
  const rows = await readJsonFile<StoredPushSub[]>(DEFAULT_SUBS_PATH, []);
  warmSubsCache = rows;
  return rows;
}

export async function savePushSubscription(
  input: z.infer<typeof pushSubSchema>,
  userAgent = "",
  db?: Client,
): Promise<number> {
  const valid = pushSubSchema.parse(input);
  const now = new Date().toISOString();
  const ua = userAgent.slice(0, 180);

  if (db || isTursoEnabled()) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute({
      sql: `INSERT INTO push_subscriptions (endpoint, p256dh, auth, user_agent, created_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent`,
      args: [valid.endpoint, valid.keys.p256dh, valid.keys.auth, ua, now],
    });
    const list = await readPushSubscriptions(client);
    return list.length;
  }

  const items = await readPushSubscriptions();
  const filtered = items.filter((item) => item.endpoint !== valid.endpoint);
  const next: StoredPushSub[] = [
    { endpoint: valid.endpoint, p256dh: valid.keys.p256dh, auth: valid.keys.auth, userAgent: ua, createdAt: now },
    ...filtered,
  ];
  await writeJsonFile(DEFAULT_SUBS_PATH, next);
  return next.length;
}

export async function removePushSubscription(endpoint?: string, db?: Client): Promise<number> {
  if (db || isTursoEnabled()) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    if (endpoint) {
      await client.execute({ sql: "DELETE FROM push_subscriptions WHERE endpoint = ?", args: [endpoint] });
    } else {
      await client.execute("DELETE FROM push_subscriptions");
    }
    const list = await readPushSubscriptions(client);
    return list.length;
  }

  if (!endpoint) {
    await writeJsonFile(DEFAULT_SUBS_PATH, []);
    return 0;
  }
  const items = await readPushSubscriptions();
  const next = items.filter((item) => item.endpoint !== endpoint);
  await writeJsonFile(DEFAULT_SUBS_PATH, next);
  return next.length;
}

export async function sendInboxPushNotifications(
  payload: { title: string; body: string; url?: string; tag?: string },
  db?: Client,
): Promise<{ sent: number; total: number; error?: string }> {
  let subs: StoredPushSub[] = [];
  let vapid: VapidKeys | null = null;
  let dbReachable = true;

  try {
    [subs, vapid] = await Promise.all([readPushSubscriptions(db), getOrCreateVapidKeys(db)]);
  } catch {
    dbReachable = false;
    subs = warmSubsCache;
    const envPub = process.env.VAPID_PUBLIC_KEY?.trim();
    const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
    vapid = envPub && envPriv ? { publicKey: envPub, privateKey: envPriv } : warmVapidCache;
  }

  if (subs.length === 0 || !vapid) return { sent: 0, total: subs.length };

  const subjectEmail = process.env.CMS_RECOVERY_EMAIL?.trim() || "emails.vikash@gmail.com";
  setVapidDetails(`mailto:${subjectEmail}`, vapid.publicKey, vapid.privateKey);

  const jsonPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    tag: payload.tag || `vk-inbox-${Date.now()}`,
    url: payload.url || "/admin?tab=inbox",
  });

  const results = await Promise.allSettled(
    subs.map((sub) =>
      sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        jsonPayload,
      ),
    ),
  );

  let sent = 0;
  let lastError = "";
  const expired: string[] = [];
  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      sent += 1;
    } else {
      const reason = res.reason as { statusCode?: number; message?: string } | undefined;
      const statusCode = reason?.statusCode;
      lastError = reason?.message || (statusCode ? `Push rejected (${statusCode})` : "Push failed");
      if (statusCode === 404 || statusCode === 410 || statusCode === 401 || statusCode === 403) {
        expired.push(subs[idx].endpoint);
      }
    }
  });

  if (dbReachable) {
    for (const endpoint of expired) {
      await removePushSubscription(endpoint, db);
    }
  }
  return { sent, total: subs.length, ...(sent === 0 && lastError ? { error: lastError } : {}) };
}
