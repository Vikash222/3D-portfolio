import fs from "node:fs/promises";
import path from "node:path";
import type { Client, Row } from "@libsql/client/http";
import { z } from "zod";
import { ensureTursoSchema, getTursoClient, isTursoEnabled } from "./turso";

export const aiLogInputSchema = z.object({
  question: z.string().trim().min(1).max(600),
  reply: z.string().trim().min(1).max(2000),
  inputMode: z.enum(["text", "voice"]).default("text"),
  engine: z.enum(["gemini", "portfolio-ai"]),
});

export const aiChatLogSchema = aiLogInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.string(),
});

export type AiLogInput = z.infer<typeof aiLogInputSchema>;
export type AiChatLog = z.infer<typeof aiChatLogSchema>;

const DEFAULT_LOGS_PATH = path.join(process.cwd(), "data", "ai-logs.json");

function mapRow(row: Row): AiChatLog {
  return {
    id: String(row.id),
    question: String(row.question),
    reply: String(row.reply),
    inputMode: row.input_mode === "voice" ? "voice" : "text",
    engine: row.engine === "gemini" ? "gemini" : "portfolio-ai",
    createdAt: String(row.created_at),
  };
}

export async function readAiLogs(limit = 200, filePath?: string, db?: Client): Promise<AiChatLog[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    const res = await client.execute({
      sql: "SELECT id, question, reply, input_mode, engine, created_at FROM ai_chat_logs ORDER BY created_at DESC LIMIT ?",
      args: [limit],
    });
    return res.rows.map(mapRow);
  }

  const target = filePath ?? DEFAULT_LOGS_PATH;
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ target, "utf8");
    const parsed = z.array(aiChatLogSchema).safeParse(JSON.parse(raw));
    if (parsed.success) {
      return [...parsed.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    }
  } catch {
    // Initialize empty logs on first read
  }
  return [];
}

async function writeAiLogs(items: AiChatLog[], filePath = DEFAULT_LOGS_PATH): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(items.slice(0, 300), null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}

export async function addAiLog(input: AiLogInput, filePath?: string, db?: Client): Promise<AiChatLog> {
  const valid = aiLogInputSchema.parse(input);
  const created: AiChatLog = {
    ...valid,
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute({
      sql: `INSERT INTO ai_chat_logs (id, question, reply, input_mode, engine, created_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [created.id, created.question, created.reply, created.inputMode, created.engine, created.createdAt],
    });
    return created;
  }

  const target = filePath ?? DEFAULT_LOGS_PATH;
  const items = await readAiLogs(300, target);
  await writeAiLogs([created, ...items], target);
  return created;
}

export async function deleteAiLog(id: string, filePath?: string, db?: Client): Promise<AiChatLog[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute({ sql: "DELETE FROM ai_chat_logs WHERE id = ?", args: [id] });
    return readAiLogs(200, undefined, client);
  }

  const target = filePath ?? DEFAULT_LOGS_PATH;
  const items = await readAiLogs(300, target);
  const next = items.filter((item) => item.id !== id);
  await writeAiLogs(next, target);
  return next;
}

export async function clearAiLogs(filePath?: string, db?: Client): Promise<AiChatLog[]> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await ensureTursoSchema(client);
    await client.execute("DELETE FROM ai_chat_logs");
    return [];
  }

  const target = filePath ?? DEFAULT_LOGS_PATH;
  await writeAiLogs([], target);
  return [];
}
