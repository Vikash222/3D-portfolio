import { connection, NextResponse } from "next/server";
import { readPortfolio } from "@/lib/portfolio-store";

export async function GET() {
  await connection();
  const data = await readPortfolio();
  const fullName = data.profile.name || "Vikash Kumar";
  const shortName = fullName.split(" ")[0] || fullName;

  return NextResponse.json(
    {
      id: "/admin",
      name: fullName,
      short_name: shortName,
      description: `Studio workspace and inbox alerts for ${fullName}.`,
      start_url: "/admin?tab=inbox",
      scope: "/admin",
      display: "standalone",
      orientation: "portrait-primary",
      background_color: "#08090D",
      theme_color: "#08090D",
      icons: [
        { src: "/admin/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/admin/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/admin/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" } },
  );
}
