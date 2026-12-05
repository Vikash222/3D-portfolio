import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://mrvikash.in";
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/resume`, changeFrequency: "weekly", priority: 0.8 },
  ];
}
