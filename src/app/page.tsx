import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { readPortfolio } from "@/lib/portfolio-store";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const data = await readPortfolio();
  const ogImage = data.seo.ogImageUrl || "/api/og";
  return {
    title: data.seo.title,
    description: data.seo.description,
    keywords: data.seo.keywords,
    icons: { icon: data.profile.logoUrl || "/icon" },
    openGraph: {
      title: data.seo.title,
      description: data.seo.description,
      url: data.profile.website || undefined,
      siteName: data.profile.name,
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: data.seo.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: data.seo.title,
      description: data.seo.description,
      images: [ogImage],
    },
  };
}

async function DynamicPortfolio() {
  await connection();
  const data = await readPortfolio();
  return <PortfolioView data={data} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#08090D] font-mono text-sm text-[#D4AF37]">
          Loading portfolio...
        </div>
      }
    >
      <DynamicPortfolio />
    </Suspense>
  );
}
