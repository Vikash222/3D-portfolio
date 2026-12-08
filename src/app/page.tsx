import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { WelcomeLoader } from "@/components/portfolio/WelcomeLoader";
import { readLivePortfolio, readPortfolio } from "@/lib/portfolio-store";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const data = await readPortfolio();
  const ogImage = data.seo.ogImageUrl || "/api/og";
  const rawIcon = data.profile.logoUrl || "/icon";
  const iconUrl = `${rawIcon}${rawIcon.includes("?") ? "&" : "?"}v=${encodeURIComponent(data.updatedAt)}`;
  return {
    title: data.seo.title,
    description: data.seo.description,
    keywords: data.seo.keywords,
    alternates: { canonical: "/" },
    ...(data.seo.googleVerificationCode
      ? { verification: { google: data.seo.googleVerificationCode } }
      : {}),
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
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
  const data = await readLivePortfolio();
  return <PortfolioView data={data} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<WelcomeLoader loop />}>
      <DynamicPortfolio />
    </Suspense>
  );
}
