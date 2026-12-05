import fs from "node:fs/promises";
import path from "node:path";
import type { Client, Row } from "@libsql/client/http";
import { z } from "zod";
import { ensureTursoSchema, getTursoClient, isTursoEnabled } from "./turso";

export const contactInputSchema = z.object({
  senderName: z.string().trim().min(1, "Name is required").max(100),
  senderEmail: z.string().trim().email("Valid email is required").max(160),
  subject: z.string().trim().min(1, "Subject is required").max(160),
  message: z.string().trim().min(1, "Message is required").max(4000),
});

export const inboxMessageSchema = contactInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.string(),
  read: z.boolean(),
  starred: z.boolean(),
});

export type ContactInput = z.infer<typeof contactInputSchema>;
export type InboxMessage = z.infer<typeof inboxMessageSchema>;

const DEFAULT_MESSAGES_PATH = path.join(process.cwd(), "data", "messages.json");

function mapRow(row: Row): InboxMessage {
  return {
    id: String(row.id),
    senderName: String(row.sender_name),
    senderEmail: String(row.sender_email),
    subject: String(row.subject),
    message: String(row.message),
    createdAt: String(row.created_at),
    read: Number(row.read) === 1,
    starred: Number(row.starred) === 1,
  };
}

export async function readMessages(filePath?: string, db?: Client): Promise<InboxMessage[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    const res = await client.execute(
      "SELECT id, sender_name, sender_email, subject, message, created_at, read, starred FROM inbox_messages ORDER BY created_at DESC",
    );
    return res.rows.map(mapRow);
  }

  const target = filePath ?? DEFAULT_MESSAGES_PATH;
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ target, "utf8");
    const parsed = z.array(inboxMessageSchema).safeParse(JSON.parse(raw));
    if (parsed.success) {
      return [...parsed.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  } catch {
    // Initialize empty inbox on first read
  }
  return [];
}

async function writeMessages(items: InboxMessage[], filePath = DEFAULT_MESSAGES_PATH): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(items, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}

export async function addMessage(
  input: ContactInput,
  filePath?: string,
  db?: Client,
): Promise<InboxMessage> {
  const valid = contactInputSchema.parse(input);
  const created: InboxMessage = {
    ...valid,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    read: false,
    starred: false,
  };

  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute({
      sql: `INSERT INTO inbox_messages (id, sender_name, sender_email, subject, message, created_at, read, starred)
            VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
      args: [
        created.id,
        created.senderName,
        created.senderEmail,
        created.subject,
        created.message,
        created.createdAt,
      ],
    });
    return created;
  }

  const target = filePath ?? DEFAULT_MESSAGES_PATH;
  const items = await readMessages(target);
  await writeMessages([created, ...items], target);
  return created;
}

export async function updateMessage(
  id: string,
  patch: Partial<Pick<InboxMessage, "read" | "starred">>,
  filePath?: string,
  db?: Client,
): Promise<InboxMessage[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    if (typeof patch.read === "boolean") {
      await client.execute({
        sql: "UPDATE inbox_messages SET read = ? WHERE id = ?",
        args: [patch.read ? 1 : 0, id],
      });
    }
    if (typeof patch.starred === "boolean") {
      await client.execute({
        sql: "UPDATE inbox_messages SET starred = ? WHERE id = ?",
        args: [patch.starred ? 1 : 0, id],
      });
    }
    return readMessages(undefined, client);
  }

  const target = filePath ?? DEFAULT_MESSAGES_PATH;
  const items = await readMessages(target);
  const next = items.map((m) => (m.id === id ? { ...m, ...patch } : m));
  await writeMessages(next, target);
  return next;
}

export async function markAllMessagesRead(filePath?: string, db?: Client): Promise<InboxMessage[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute("UPDATE inbox_messages SET read = 1");
    return readMessages(undefined, client);
  }

  const target = filePath ?? DEFAULT_MESSAGES_PATH;
  const items = await readMessages(target);
  const next = items.map((m) => ({ ...m, read: true }));
  await writeMessages(next, target);
  return next;
}

export async function deleteMessage(
  id: string,
  filePath?: string,
  db?: Client,
): Promise<InboxMessage[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute({ sql: "DELETE FROM inbox_messages WHERE id = ?", args: [id] });
    return readMessages(undefined, client);
  }

  const target = filePath ?? DEFAULT_MESSAGES_PATH;
  const items = await readMessages(target);
  const next = items.filter((m) => m.id !== id);
  await writeMessages(next, target);
  return next;
}
