"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, FileText, Printer, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DEFAULT_ID_CARD, type IdCardConfig, type PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { buildVCardString } from "@/lib/vcard";
import { HeroTiltCard } from "./HeroTiltCard";
import { ParticleMeshCanvas } from "./ParticleMeshCanvas";
import { PortfolioThemeWrapper } from "./PortfolioThemeWrapper";

const CARD_THEMES: Record<
  IdCardConfig["cardStyle"],
  {
    shell: string;
    banner: string;
    logoBox: string;
    subStrip: string;
    body: string;
    photoFrame: string;
    qrFrame: string;
    footer: string;
  }
> = {
  "university-red": {
    shell: "border-[#991b1b]/60 bg-[#f3f4f6] text-[#111827]",
    banner: "bg-[#b41e22] text-white",
    logoBox: "bg-white text-[#b41e22]",
    subStrip: "bg-[#d5d8de] text-[#1f2937] border-y border-neutral-300",
    body: "bg-[#f3f4f6] text-[#111827]",
    photoFrame: "border-2 border-neutral-800 bg-white",
    qrFrame: "border border-neutral-300 bg-white text-neutral-700",
    footer: "bg-[#b41e22]",
  },
  "obsidian-gold": {
    shell: "border-[#d4af37]/50 bg-[#0d1017] text-[#f5f2ea]",
    banner: "bg-gradient-to-r from-[#1a1508] via-[#27200d] to-[#1a1508] text-[#f5f2ea] border-b border-[#d4af37]/40",
    logoBox: "bg-[#d4af37] text-[#08090d]",
    subStrip: "bg-[#161b26] text-[#d4af37] border-b border-[#d4af37]/25",
    body: "bg-[#0d1017] text-[#f5f2ea]",
    photoFrame: "border-2 border-[#d4af37]/70 bg-black",
    qrFrame: "border border-[#d4af37]/40 bg-white text-neutral-800",
    footer: "bg-[#d4af37]",
  },
  "executive-slate": {
    shell: "border-sky-500/40 bg-[#0b1222] text-slate-50",
    banner: "bg-[#1e3a8a] text-white",
    logoBox: "bg-white text-[#1e3a8a]",
    subStrip: "bg-[#172554] text-sky-200 border-y border-sky-400/25",
    body: "bg-[#0f172a] text-slate-100",
    photoFrame: "border-2 border-sky-400/60 bg-slate-900",
    qrFrame: "border border-sky-400/30 bg-white text-slate-800",
    footer: "bg-[#1e3a8a]",
  },
};

export function DigitalCardView({
  data,
  qrDataUrl,
  qrCaption,
  shareUrl,
}: {
  data: PortfolioData;
  qrDataUrl: string;
  qrCaption: string;
  shareUrl: string;
}) {
  const { profile, theme } = data;
  const card = { ...DEFAULT_ID_CARD, ...data.idCard };
  const palette = CARD_THEMES[card.cardStyle] ?? CARD_THEMES["university-red"];
  const [copied, setCopied] = useState(false);

  const downloadVCard = () => {
    const baseUrl = normalizeExternalUrl(profile.website) || shareUrl;
    const blob = new Blob([buildVCardString(data, baseUrl)], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profile.name.toLowerCase().replace(/\s+/g, "-")}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCardLink = async () => {
    const target = typeof window !== "undefined" ? window.location.href : shareUrl;
    await navigator.clipboard.writeText(target);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    const target = typeof window !== "undefined" ? window.location.href : shareUrl;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${profile.name} — Identity Card`, text: card.orgName, url: target });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    await copyCardLink();
  };

  if (!card.enabled) {
    return (
      <PortfolioThemeWrapper theme={theme}>
        <div className="flex min-h-screen items-center justify-center bg-architectural-grid p-4">
          <Card className="max-w-sm space-y-4 p-6 text-center">
            <p className="font-heading text-lg font-bold">Identity Card Unavailable</p>
            <p className="text-xs text-muted-foreground">This card is currently hidden in CMS settings.</p>
            <Button asChild size="sm">
              <Link href="/">Back to Portfolio</Link>
            </Button>
          </Card>
        </div>
      </PortfolioThemeWrapper>
    );
  }

  const rows: Array<[string, string]> = [
    ["Name", profile.name.toUpperCase()],
    ["Department", card.department || "—"],
    ["Course", card.course || "—"],
    ["Section", card.section || "—"],
    ["Blood Group", card.bloodGroup || "—"],
  ];

  return (
    <PortfolioThemeWrapper theme={theme}>
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-architectural-grid px-4 py-8 print:bg-white print:p-0">
        <div className="print:hidden">
          <ParticleMeshCanvas />
        </div>

        <div className="relative z-10 w-full max-w-[580px] space-y-5">
          <div className="flex items-center justify-between print:hidden">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Portfolio
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/resume">
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Resume
              </Link>
            </Button>
          </div>

          <HeroTiltCard maxDeg={6}>
            <div className={`overflow-hidden rounded-2xl border-2 shadow-2xl ${palette.shell}`}>
              {/* Top Authority Banner */}
              <div className={`flex items-center gap-3 px-4 py-3 sm:px-5 ${palette.banner}`}>
                <div className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 shadow ${palette.logoBox}`}>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-current text-[10px] font-black">
                    {card.badgeLogoText.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="font-heading text-lg font-black tracking-tight">{card.badgeLogoText}</span>
                </div>
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <h1 className="truncate font-heading text-sm font-extrabold tracking-wide uppercase sm:text-base">
                    {card.orgName}
                  </h1>
                  <p className="truncate text-[11px] font-medium opacity-95 sm:text-xs">{card.orgSubtitle}</p>
                </div>
              </div>

              {/* Centered Identity Card Strip */}
              <div className={`py-1 text-center font-heading text-xs font-extrabold tracking-[0.22em] uppercase sm:text-sm ${palette.subStrip}`}>
                IDENTITY CARD
              </div>

              {/* Horizontal PVC Card Body: Photo | 5 Fields | Contact QR */}
              <div className={`flex flex-col items-center gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-5 ${palette.body}`}>
                {card.showPhoto && (
                  <div className={`h-32 w-24 shrink-0 overflow-hidden rounded-sm shadow ${palette.photoFrame}`}>
                    <Image
                      src={profile.logoUrl || profile.heroPortrait}
                      alt={profile.name}
                      width={120}
                      height={160}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                )}

                <div className="w-full min-w-0 flex-1 space-y-1.5 text-[13px] sm:text-sm">
                  {rows.map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[96px_12px_1fr] items-baseline leading-snug">
                      <span className="font-semibold opacity-90">{label}</span>
                      <span className="font-bold">:</span>
                      <span className="truncate font-bold tracking-tight">{value}</span>
                    </div>
                  ))}
                </div>

                {card.showQr && (
                  <div className={`flex shrink-0 flex-col items-center rounded-lg p-1.5 shadow-sm ${palette.qrFrame}`}>
                    <Image
                      src={qrDataUrl}
                      alt={`Contact QR for ${profile.name}`}
                      width={104}
                      height={104}
                      unoptimized
                      className="h-24 w-24"
                    />
                    <span className="mt-1 font-mono text-[8px] font-bold tracking-wider uppercase">
                      {qrCaption}
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom Accent Bar */}
              <div className={`h-3 w-full ${palette.footer}`} />
            </div>
          </HeroTiltCard>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 print:hidden">
            <Button type="button" size="sm" onClick={downloadVCard}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Save Contact
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Print Card
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void copyCardLink()}>
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void handleShare()}>
              <Share2 className="mr-1.5 h-3.5 w-3.5" />
              Share
            </Button>
          </div>
        </div>
      </div>
    </PortfolioThemeWrapper>
  );
}
