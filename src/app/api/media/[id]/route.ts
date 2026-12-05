import { connection } from "next/server";
import { readMediaFromTurso } from "@/lib/media-store";
import { isTursoEnabled } from "@/lib/turso";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  if (!isTursoEnabled()) {
    return new Response("Not found", { status: 404 });
  }
  const { id } = await context.params;
  if (!/^media-[a-z0-9-]+$/i.test(id)) {
    return new Response("Invalid media id", { status: 400 });
  }
  const media = await readMediaFromTurso(id);
  if (!media) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(media.buffer), {
    headers: {
      "Content-Type": media.contentType,
      "Content-Disposition": `inline; filename="${media.filename.replace(/[^a-z0-9.-]/gi, "_")}"`,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
