import type { Client } from "@libsql/client/http";
import { ensureTursoSchema, getTursoClient } from "./turso";

export interface StoredMedia {
  id: string;
  filename: string;
  contentType: string;
  buffer: Buffer;
}

export async function saveMediaToTurso(
  input: { id: string; filename: string; contentType: string; buffer: Buffer },
  db?: Client,
): Promise<void> {
  const client = db ?? getTursoClient();
  await ensureTursoSchema(client);
  await client.execute({
    sql: `INSERT INTO uploaded_media (id, filename, content_type, data_base64, created_at)
          VALUES (?, ?, ?, ?, ?)`,
    args: [
      input.id,
      input.filename,
      input.contentType,
      input.buffer.toString("base64"),
      new Date().toISOString(),
    ],
  });
}

export async function readMediaFromTurso(
  id: string,
  db?: Client,
): Promise<StoredMedia | null> {
  const client = db ?? getTursoClient();
  await ensureTursoSchema(client);
  const res = await client.execute({
    sql: "SELECT id, filename, content_type, data_base64 FROM uploaded_media WHERE id = ? LIMIT 1",
    args: [id],
  });
  const row = res.rows[0];
  if (!row || typeof row.data_base64 !== "string") return null;
  return {
    id: String(row.id),
    filename: String(row.filename),
    contentType: String(row.content_type),
    buffer: Buffer.from(row.data_base64, "base64"),
  };
}
