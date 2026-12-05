import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import QRCode from "qrcode";
import { DigitalCardView } from "@/components/portfolio/DigitalCardView";
import { readPortfolio } from "@/lib/portfolio-store";
import { normalizeExternalUrl } from "@/lib/url";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const data = await readPortfolio();
  return {
    title: `${data.profile.name} — Digital Visiting Card`,
    description: `Scan QR or save contact card for ${data.profile.name} (${data.profile.roleLine}).`,
    alternates: { canonical: "/card" },
  };
}

async function DynamicCard() {
  await connection();
  const data = await readPortfolio();
  const baseUrl = normalizeExternalUrl(data.profile.website) || "https://mrvikash.in";
  const shareUrl = `${baseUrl.replace(/\/$/, "")}/card`;
  const qrDataUrl = await QRCode.toDataURL(baseUrl, {
    width: 336,
    margin: 1,
    color: { dark: "#08090D", light: "#FFFFFF" },
  });
  return <DigitalCardView data={data} qrDataUrl={qrDataUrl} shareUrl={shareUrl} />;
}

export default function CardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#08090d] font-mono text-sm text-[#d4af37]">
          Loading digital visiting card...
        </div>
      }
    >
      <DynamicCard />
    </Suspense>
  );
}
