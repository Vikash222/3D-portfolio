import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      id: "/admin",
      name: "Vikash Portfolio CMS",
      short_name: "Portfolio CMS",
      description: "Manage portfolio content, inbox messages, AI question logs, and instant push alerts.",
      start_url: "/admin?tab=inbox",
      scope: "/admin",
      display: "standalone",
      orientation: "portrait-primary",
      background_color: "#08090D",
      theme_color: "#08090D",
      icons: [
        { src: "/admin/icon/192", sizes: "192x192", type: "image/png", purpose: "any maskable" },
        { src: "/admin/icon/512", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } },
  );
}
