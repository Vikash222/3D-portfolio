import fs from "node:fs/promises";
import path from "node:path";
import { readMediaFromTurso } from "./media-store";
import { readPortfolio } from "./portfolio-store";

export async function resolveAdminLogoDataUrl(): Promise<{ name: string; dataUrl: string | null }> {
  const portfolio = await readPortfolio();
  const name = portfolio.profile.name || "Vikash Kumar";
  const src = (portfolio.profile.logoUrl || portfolio.profile.heroPortrait || "").trim();

  if (src.startsWith("/api/media/")) {
    const id = src.replace("/api/media/", "").split("?")[0] ?? "";
    if (/^media-[a-z0-9-]+$/i.test(id)) {
      const media = await readMediaFromTurso(id);
      if (media?.buffer) {
        return { name, dataUrl: `data:${media.contentType};base64,${media.buffer.toString("base64")}` };
      }
    }
  }

  if (src.startsWith("/")) {
    const publicDir = path.resolve(process.cwd(), "public");
    const target = path.resolve(publicDir, src.replace(/^\/+/, ""));
    if (target.startsWith(publicDir + path.sep)) {
      try {
        const bytes = await fs.readFile(/*turbopackIgnore: true*/ target);
        const ext = path.extname(target).toLowerCase();
        const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
        return { name, dataUrl: `data:${mime};base64,${bytes.toString("base64")}` };
      } catch {
        // Fallback below
      }
    }
  }

  if (src.startsWith("https://")) {
    return { name, dataUrl: src };
  }

  return { name, dataUrl: null };
}
