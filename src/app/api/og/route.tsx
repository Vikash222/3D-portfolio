import fs from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { readMediaFromTurso } from "@/lib/media-store";
import { readPortfolio } from "@/lib/portfolio-store";
import { resolveThemeTokens } from "@/lib/themes";
import { isTursoEnabled } from "@/lib/turso";

async function loadLocalPortraitDataUrl(portraitUrl: string): Promise<string | null> {
  if (portraitUrl.startsWith("/api/media/") && isTursoEnabled()) {
    const id = portraitUrl.replace("/api/media/", "").split("?")[0];
    const media = await readMediaFromTurso(id);
    if (media && media.contentType.startsWith("image/") && media.contentType !== "image/svg+xml") {
      return `data:${media.contentType};base64,${media.buffer.toString("base64")}`;
    }
    return null;
  }
  if (!portraitUrl.startsWith("/")) return null;
  const rel = portraitUrl.replace(/^\/+/, "");
  const fullPath = path.join(process.cwd(), "public", rel);
  const publicDir = path.join(process.cwd(), "public");
  if (!fullPath.startsWith(publicDir)) return null;
  try {
    const buf = await fs.readFile(/*turbopackIgnore: true*/ fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const mime =
      ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET() {
  await connection();
  const data = await readPortfolio();
  const t = resolveThemeTokens(data.theme.presetId, data.theme.customAccent);
  const portrait = await loadLocalPortraitDataUrl(data.profile.heroPortrait);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "56px 64px",
          background: t.bg,
          color: t.text,
          borderBottom: `6px solid ${t.accent}`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "700px", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              fontSize: "20px",
              color: t.accent,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <span>{data.profile.website.replace(/^https?:\/\//, "") || "PORTFOLIO"}</span>
            <span>·</span>
            <span>{data.profile.location}</span>
          </div>
          <div style={{ fontSize: "68px", fontWeight: 800, lineHeight: 1.05 }}>{data.profile.name}</div>
          <div style={{ fontSize: "26px", color: t.muted, lineHeight: 1.35 }}>
            {data.profile.roleLine}
          </div>
          <div style={{ display: "flex", gap: "16px", marginTop: "10px" }}>
            {data.metrics.slice(0, 3).map((m) => (
              <div
                key={m.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "12px 18px",
                  background: t.surface,
                  border: `1px solid ${t.accent}`,
                  borderRadius: "12px",
                }}
              >
                <span style={{ fontSize: "26px", fontWeight: 700, color: t.accent }}>{m.value}</span>
                <span style={{ fontSize: "14px", color: t.muted }}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>
        {portrait && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portrait}
            alt={data.profile.name}
            width={360}
            height={480}
            style={{ objectFit: "contain", borderRadius: "24px" }}
          />
        )}
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
