"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  Printer,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  { shell: string; header: string; sub: string; cell: string; badge: string; divider: string }
> = {
  "lanyard-obsidian": {
    shell: "border-[#d4af37]/50 bg-gradient-to-b from-[#131722] via-[#0c0f17] to-[#08090d] text-[#f5f2ea]",
    header: "border-b border-[#d4af37]/30 bg-gradient-to-r from-[#d4af37]/20 via-[#d4af37]/10 to-transparent",
    sub: "text-[#9ba3b4]",
    cell: "border-[#d4af37]/20 bg-white/[0.03]",
    badge: "border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]",
    divider: "border-[#d4af37]/20",
  },
  "executive-slate": {
    shell: "border-sky-400/40 bg-gradient-to-b from-[#0f172a] via-[#0b1222] to-[#070b14] text-slate-50",
    header: "border-b border-sky-400/25 bg-gradient-to-r from-sky-500/20 via-indigo-500/10 to-transparent",
    sub: "text-slate-400",
    cell: "border-sky-400/20 bg-white/[0.03]",
    badge: "border-sky-400/50 bg-sky-400/15 text-sky-300",
    divider: "border-sky-400/20",
  },
  "minimal-ivory": {
    shell: "border-stone-300 bg-gradient-to-b from-[#ffffff] via-[#faf8f4] to-[#f2eee6] text-stone-900",
    header: "border-b border-stone-300 bg-gradient-to-r from-[#18181b] to-[#27272a] text-stone-50",
    sub: "text-stone-500",
    cell: "border-stone-200 bg-white/80",
    badge: "border-amber-700/35 bg-amber-500/10 text-amber-800",
    divider: "border-stone-200",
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
  const palette = CARD_THEMES[card.cardStyle];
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
        await navigator.share({ title: `${profile.name} — ID Card`, text: card.designation, url: target });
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
            <p className="font-heading text-lg font-bold">Digital ID Card Unavailable</p>
            <p className="text-xs text-muted-foreground">This credential is currently private in CMS settings.</p>
            <Button asChild size="sm">
              <Link href="/">Back to Portfolio</Link>
            </Button>
          </Card>
        </div>
      </PortfolioThemeWrapper>
    );
  }

  return (
    <PortfolioThemeWrapper theme={theme}>
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-architectural-grid px-4 py-8 print:bg-white print:p-0">
        <div className="print:hidden">
          <ParticleMeshCanvas />
        </div>

        <div className="relative z-10 w-full max-w-[400px] space-y-5">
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

          {/* Visual Lanyard Strap & Clasp */}
          <div className="flex flex-col items-center print:hidden">
            <div className="h-7 w-5 rounded-t-sm bg-gradient-to-b from-primary/30 to-primary/70 shadow-inner" />
            <div className="h-3 w-7 rounded-sm border border-white/20 bg-neutral-400 shadow" />
          </div>

          <HeroTiltCard maxDeg={7} className="-mt-1.5">
            <div
              className={`relative overflow-hidden rounded-[26px] border-2 shadow-2xl ${palette.shell}`}
            >
              {/* PVC Slot Punch Hole */}
              <div className="flex justify-center pt-3">
                <span className="h-3 w-14 rounded-full border border-current/25 bg-black/50 shadow-inner" />
              </div>

              {/* Authority Header */}
              <div className={`mt-2.5 flex items-center justify-between px-5 py-3 ${palette.header}`}>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="truncate">{card.orgName}</span>
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[9px] tracking-wider opacity-75 uppercase">
                    {card.orgSubtitle}
                  </p>
                </div>
                {/* Smart Metallic EMV Chip */}
                <div
                  aria-hidden="true"
                  className="grid h-7 w-9 shrink-0 grid-cols-3 gap-[1px] rounded-md border border-amber-500/50 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 p-1 shadow"
                >
                  <span className="border-r border-b border-amber-900/35" />
                  <span className="border-r border-b border-amber-900/35" />
                  <span className="border-b border-amber-900/35" />
                  <span className="border-r border-amber-900/35" />
                  <span className="border-r border-amber-900/35" />
                  <span />
                </div>
              </div>

              {/* Main Identity Body */}
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-4">
                  {card.showPhoto && (
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-current/20 bg-black shadow-md">
                      <Image
                        src={profile.logoUrl || profile.heroPortrait}
                        alt={profile.name}
                        width={96}
                        height={116}
                        className="h-full w-full object-cover object-top"
                      />
                      {profile.isAvailable && (
                        <span
                          title={profile.availabilityText}
                          className="absolute bottom-1.5 right-1.5 h-2.5 w-2.5 rounded-full border border-black bg-emerald-400"
                        />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Badge variant="outline" className={`font-mono text-[10px] tracking-wider ${palette.badge}`}>
                      ID · {card.badgeNumber}
                    </Badge>
                    <h1 className="truncate font-heading text-2xl font-extrabold tracking-tight">
                      {profile.name}
                    </h1>
                    <p className="text-xs font-medium leading-snug opacity-90">{card.designation}</p>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className={`rounded-lg border px-2.5 py-2 ${palette.cell}`}>
                    <p className={`font-mono text-[9px] uppercase ${palette.sub}`}>Department</p>
                    <p className="mt-0.5 truncate font-semibold">{card.department}</p>
                  </div>
                  <div className={`rounded-lg border px-2.5 py-2 ${palette.cell}`}>
                    <p className={`font-mono text-[9px] uppercase ${palette.sub}`}>Valid Thru</p>
                    <p className="mt-0.5 truncate font-mono font-semibold">{card.validThru}</p>
                  </div>
                  <div className={`rounded-lg border px-2.5 py-2 ${palette.cell}`}>
                    <p className={`font-mono text-[9px] uppercase ${palette.sub}`}>Base Location</p>
                    <p className="mt-0.5 truncate font-semibold">{profile.location}</p>
                  </div>
                  <div className={`rounded-lg border px-2.5 py-2 ${palette.cell}`}>
                    <p className={`font-mono text-[9px] uppercase ${palette.sub}`}>Email</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] font-medium">{profile.email}</p>
                  </div>
                  {card.phone && (
                    <div className={`rounded-lg border px-2.5 py-2 ${palette.cell}`}>
                      <p className={`font-mono text-[9px] uppercase ${palette.sub}`}>Phone</p>
                      <p className="mt-0.5 truncate font-mono font-semibold">{card.phone}</p>
                    </div>
                  )}
                  {card.bloodGroup && (
                    <div className={`rounded-lg border px-2.5 py-2 ${palette.cell}`}>
                      <p className={`font-mono text-[9px] uppercase ${palette.sub}`}>Blood Group</p>
                      <p className="mt-0.5 truncate font-mono font-bold text-rose-400">{card.bloodGroup}</p>
                    </div>
                  )}
                </div>

                {/* QR & Signature Footer */}
                {(card.showQr || card.showSignature) && (
                  <div className={`flex items-center justify-between gap-4 border-t pt-4 ${palette.divider}`}>
                    {card.showQr && (
                      <div className="flex items-center gap-3">
                        <div className="shrink-0 rounded-xl bg-white p-1.5 shadow">
                          <Image
                            src={qrDataUrl}
                            alt={`QR code for ${profile.name}`}
                            width={112}
                            height={112}
                            unoptimized
                            className="h-24 w-24"
                          />
                        </div>
                        <p className={`max-w-[120px] font-mono text-[10px] leading-relaxed ${palette.sub}`}>
                          {qrCaption}
                        </p>
                      </div>
                    )}
                    {card.showSignature && (
                      <div className="ml-auto flex flex-col items-end justify-end text-right">
                        <p className="font-heading text-lg italic tracking-tight opacity-85">{profile.name}</p>
                        <div className="mt-1 flex h-4 items-end gap-[2px] opacity-40" aria-hidden="true">
                          {[3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 3].map((w, i) => (
                            <span key={i} className="h-full bg-current" style={{ width: `${w}px` }} />
                          ))}
                        </div>
                        <p className={`mt-1 font-mono text-[8px] tracking-widest uppercase ${palette.sub}`}>
                          Authorized Signatory
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className={`border-t px-5 py-2 text-center font-mono text-[9px] tracking-[0.2em] uppercase ${palette.divider} ${palette.sub}`}>
                VERIFIED CREDENTIAL · {card.badgeNumber}
              </div>
            </div>
          </HeroTiltCard>

          <div className="space-y-2 print:hidden">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="sm" onClick={downloadVCard}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Save Contact (.vcf)
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="mr-1.5 h-3.5 w-3.5" />
                Print ID Card
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyCardLink()}>
                {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                {copied ? "Copied!" : "Copy Card Link"}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => void handleShare()}>
                <Share2 className="mr-1.5 h-3.5 w-3.5" />
                Share Badge
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PortfolioThemeWrapper>
  );
}
