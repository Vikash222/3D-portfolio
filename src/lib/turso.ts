import { createClient, type Client } from "@libsql/client/http";

let cachedClient: Client | null = null;
const initializedClients = new WeakSet<Client>();

export function isTursoEnabled(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL?.trim());
}

export function getTursoClient(): Client {
  if (cachedClient) return cachedClient;
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) {
    throw new Error("TURSO_DATABASE_URL is not configured");
  }
  cachedClient = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN?.trim(),
  });
  return cachedClient;
}

export async function ensureTursoSchema(client: Client): Promise<void> {
  if (initializedClients.has(client)) return;
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS kv_store (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS inbox_messages (
        id TEXT PRIMARY KEY,
        sender_name TEXT NOT NULL,
        sender_email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        starred INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE INDEX IF NOT EXISTS idx_inbox_created_at ON inbox_messages (created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS uploaded_media (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        content_type TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        reset_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS ai_chat_logs (
        id TEXT PRIMARY KEY,
        question TEXT NOT NULL,
        reply TEXT NOT NULL,
        input_mode TEXT NOT NULL DEFAULT 'text',
        engine TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_ai_logs_created_at ON ai_chat_logs (created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS push_subscriptions (
        endpoint TEXT PRIMARY KEY,
        p256dh TEXT NOT NULL,
        auth TEXT NOT NULL,
        user_agent TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`,
    ],
    "write",
  );
  initializedClients.add(client);
}

export async function getKvJson<T>(key: string, client: Client): Promise<T | null> {
  await ensureTursoSchema(client);
  const res = await client.execute({
    sql: "SELECT value FROM kv_store WHERE key = ? LIMIT 1",
    args: [key],
  });
  const row = res.rows[0];
  if (!row || typeof row.value !== "string") return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function setKvJson(key: string, value: unknown, client: Client): Promise<void> {
  await ensureTursoSchema(client);
  await client.execute({
    sql: `INSERT INTO kv_store (key, value, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [key, JSON.stringify(value), new Date().toISOString()],
  });
}
