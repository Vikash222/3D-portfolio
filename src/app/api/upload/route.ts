import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isCmsAuthenticated } from "@/lib/auth";
import { readPortfolio, savePortfolio } from "@/lib/portfolio-store";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "application/pdf": ".pdf",
};
const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 10MB limit" }, { status: 400 });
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
    const filename = `${safeStem}-${Date.now()}${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), Buffer.from(await file.arrayBuffer()));

    const url = `/uploads/${filename}`;
    const label = typeof labelRaw === "string" && labelRaw.trim() ? labelRaw.trim() : file.name;
    const item = { id: `media-${Date.now()}`, label, url, kind } as const;
    const current = await readPortfolio();
    await savePortfolio({ ...current, media: [item, ...current.media] });
    revalidatePath("/");
    return NextResponse.json({ ok: true, item });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
