import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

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

export async function readMessages(filePath = DEFAULT_MESSAGES_PATH): Promise<InboxMessage[]> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, "utf8");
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
  filePath = DEFAULT_MESSAGES_PATH,
): Promise<InboxMessage> {
  const valid = contactInputSchema.parse(input);
  const items = await readMessages(filePath);
  const created: InboxMessage = {
    ...valid,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    read: false,
    starred: false,
  };
  await writeMessages([created, ...items], filePath);
  return created;
}

export async function updateMessage(
  id: string,
  patch: Partial<Pick<InboxMessage, "read" | "starred">>,
  filePath = DEFAULT_MESSAGES_PATH,
): Promise<InboxMessage[]> {
  const items = await readMessages(filePath);
  const next = items.map((m) => (m.id === id ? { ...m, ...patch } : m));
  await writeMessages(next, filePath);
  return next;
}

export async function markAllMessagesRead(filePath = DEFAULT_MESSAGES_PATH): Promise<InboxMessage[]> {
  const items = await readMessages(filePath);
  const next = items.map((m) => ({ ...m, read: true }));
  await writeMessages(next, filePath);
  return next;
}

export async function deleteMessage(
  id: string,
  filePath = DEFAULT_MESSAGES_PATH,
): Promise<InboxMessage[]> {
  const items = await readMessages(filePath);
  const next = items.filter((m) => m.id !== id);
  await writeMessages(next, filePath);
  return next;
}
