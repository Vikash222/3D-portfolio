import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import QRCode from "qrcode";
import { DigitalCardView } from "@/components/portfolio/DigitalCardView";
import { readPortfolio } from "@/lib/portfolio-store";
import { normalizeExternalUrl } from "@/lib/url";
import { resolveCardQrPayload } from "@/lib/vcard";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const data = await readPortfolio();
  return {
    title: `${data.profile.name} — Contact Card`,
    description: `Connect with ${data.profile.name} (${data.idCard.headline}) via phone, WhatsApp, email, or QR contact card.`,
    alternates: { canonical: "/card" },
  };
}

async function DynamicCard() {
  await connection();
  const data = await readPortfolio();
  const baseUrl = normalizeExternalUrl(data.profile.website) || "https://mrvikash.in";
  const shareUrl = `${baseUrl.replace(/\/$/, "")}/card`;
  const { payload, caption } = resolveCardQrPayload(data, baseUrl);
  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#08090D", light: "#FFFFFF" },
  });
  return <DigitalCardView data={data} qrDataUrl={qrDataUrl} qrCaption={caption} shareUrl={shareUrl} />;
}

export default function CardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#08090d] font-mono text-sm text-[#d4af37]">
          Loading contact card...
        </div>
      }
    >
      <DynamicCard />
    </Suspense>
  );
}
