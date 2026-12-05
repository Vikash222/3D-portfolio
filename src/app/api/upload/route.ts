import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireCmsAuth } from "@/lib/auth";
import { saveMediaToTurso } from "@/lib/media-store";
import { readPortfolio, savePortfolio } from "@/lib/portfolio-store";
import { reportSystemAlert } from "@/lib/system-alerts";
import { isTursoEnabled } from "@/lib/turso";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};
const MAX_BYTES = 4 * 1024 * 1024;

function hasValidMagicBytes(mime: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  }
  if (mime === "application/pdf") {
    return buf.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  return false;
}

export async function POST(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    const kindRaw = form.get("kind");
    const labelRaw = form.get("label");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json({ error: "Only PNG, JPG, WEBP, and PDF files are allowed." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 4MB limit" }, { status: 400 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidMagicBytes(file.type, buffer)) {
      return NextResponse.json({ error: "File content does not match declared file type." }, { status: 400 });
    }

    const kind =
      kindRaw === "portrait" || kindRaw === "project" || kindRaw === "document"
        ? kindRaw
        : ext === ".pdf"
          ? "document"
          : "project";
    const safeStem = path
      .basename(file.name, path.extname(file.name))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "asset";
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const filename = `${safeStem}-${Date.now()}${ext}`;

    let url = `/uploads/${filename}`;
    if (isTursoEnabled()) {
      await saveMediaToTurso({ id, filename, contentType: file.type, buffer });
      url = `/api/media/${id}`;
    } else {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, filename), buffer);
    }

    const label = typeof labelRaw === "string" && labelRaw.trim() ? labelRaw.trim() : file.name;
    const item = { id, label, url, kind } as const;
    const current = await readPortfolio();
    await savePortfolio({ ...current, media: [item, ...current.media] });
    revalidatePath("/");
    revalidatePath("/resume");
    revalidatePath("/card");
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    await reportSystemAlert("Media Upload Error", err, "POST /api/upload");
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
