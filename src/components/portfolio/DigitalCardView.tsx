"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Check,
  Copy,
  Download,
  FileText,
  FolderGit2,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DEFAULT_ID_CARD, type IdCardConfig, type PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { buildVCardString } from "@/lib/vcard";
import { HeroTiltCard } from "./HeroTiltCard";
import { ParticleMeshCanvas } from "./ParticleMeshCanvas";
import { PortfolioThemeWrapper } from "./PortfolioThemeWrapper";

const CARD_STYLES: Record<
  IdCardConfig["cardStyle"],
  { card: string; tile: string; accent: string; muted: string }
> = {
  "obsidian-gold": {
    card: "border-[#d4af37]/40 bg-gradient-to-b from-[#131722] via-[#0d1018] to-[#08090d] text-[#f5f2ea]",
    tile: "border-[#d4af37]/20 bg-white/[0.04] hover:border-[#d4af37]/50 hover:text-[#d4af37]",
    accent: "text-[#d4af37]",
    muted: "text-[#9ba3b4]",
  },
  "emerald-platinum": {
    card: "border-emerald-400/35 bg-gradient-to-b from-[#0b1f1c] via-[#081513] to-[#050d0c] text-emerald-50",
    tile: "border-emerald-400/20 bg-white/[0.04] hover:border-emerald-400/50 hover:text-emerald-300",
    accent: "text-emerald-300",
    muted: "text-emerald-200/70",
  },
  "ivory-clean": {
    card: "border-stone-300 bg-gradient-to-b from-[#ffffff] to-[#f4f1ea] text-stone-900",
    tile: "border-stone-200 bg-white/80 hover:border-stone-400 hover:text-amber-700",
    accent: "text-amber-700",
    muted: "text-stone-500",
  },
  "white-black": {
    card: "border-zinc-300 bg-gradient-to-b from-[#ffffff] to-[#f4f4f5] text-zinc-950",
    tile: "border-zinc-200 bg-white hover:border-zinc-900 hover:text-zinc-950",
    accent: "text-zinc-950",
    muted: "text-zinc-600",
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
  const palette = CARD_STYLES[card.cardStyle] ?? CARD_STYLES["obsidian-gold"];
  const [copied, setCopied] = useState(false);

  const phoneHref = card.phone.replace(/[^\d+]/g, "");
  const waDigits = card.whatsapp.replace(/\D/g, "");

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
        await navigator.share({ title: `${profile.name} — Contact Card`, text: card.headline, url: target });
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
            <p className="font-heading text-lg font-bold">Contact Card Private</p>
            <p className="text-xs text-muted-foreground">This contact card is disabled in CMS settings.</p>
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
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-architectural-grid px-4 py-10">
        <ParticleMeshCanvas />

        <div className="relative z-10 w-full max-w-md space-y-5">
          <div className="flex items-center justify-between">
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

          <HeroTiltCard maxDeg={7}>
            <Card className={`overflow-hidden rounded-3xl border shadow-2xl ${palette.card}`}>
              <CardContent className="space-y-5 p-6">
                <div className="flex items-center gap-4">
                  {card.showPhoto && (
                    <div className="relative shrink-0">
                      <Image
                        src={profile.logoUrl || profile.heroPortrait}
                        alt={profile.name}
                        width={76}
                        height={76}
                        className="h-19 w-19 rounded-2xl border-2 border-primary/60 bg-black object-cover object-top shadow-lg"
                      />
                      {profile.isAvailable && (
                        <span
                          title={profile.availabilityText}
                          className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#08090d] bg-emerald-400"
                        />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <h1 className="truncate font-heading text-2xl font-extrabold tracking-tight">{profile.name}</h1>
                    <p className={`text-xs font-medium leading-snug ${palette.accent}`}>{card.headline}</p>
                    <p className={`inline-flex items-center gap-1 font-mono text-[11px] ${palette.muted}`}>
                      <MapPin className="h-3 w-3 shrink-0" />
                      {profile.location}
                    </p>
                  </div>
                </div>

                {card.tagline && (
                  <p className={`text-xs leading-relaxed ${palette.muted}`}>{card.tagline}</p>
                )}

                <div className="grid gap-2 text-xs">
                  {card.showPhone && phoneHref && (
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`tel:${phoneHref}`}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${palette.tile}`}
                      >
                        <Phone className={`h-4 w-4 shrink-0 ${palette.accent}`} />
                        <span className="truncate font-mono">{card.phone}</span>
                      </a>
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${palette.tile}`}
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                            WhatsApp
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </a>
                      )}
                    </div>
                  )}

                  {card.showEmail && profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${palette.tile}`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Mail className={`h-4 w-4 shrink-0 ${palette.accent}`} />
                        <span className="truncate font-mono">{profile.email}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    </a>
                  )}

                  {card.showLinks && (
                    <div className="grid grid-cols-2 gap-2">
                      {profile.website && (
                        <a
                          href={normalizeExternalUrl(profile.website)}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${palette.tile}`}
                        >
                          <Globe className={`h-4 w-4 shrink-0 ${palette.accent}`} />
                          <span className="truncate">{profile.website.replace(/^https?:\/\//, "")}</span>
                        </a>
                      )}
                      {profile.github && (
                        <a
                          href={normalizeExternalUrl(profile.github)}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${palette.tile}`}
                        >
                          <FolderGit2 className={`h-4 w-4 shrink-0 ${palette.accent}`} />
                          <span className="truncate">GitHub</span>
                        </a>
                      )}
                      {profile.linkedin && (
                        <a
                          href={normalizeExternalUrl(profile.linkedin)}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${palette.tile}`}
                        >
                          <Briefcase className={`h-4 w-4 shrink-0 ${palette.accent}`} />
                          <span className="truncate">LinkedIn</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {card.showQr && (
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-current/10 bg-black/20 p-3.5">
                    <div className="shrink-0 rounded-xl bg-white p-2 shadow">
                      <Image
                        src={qrDataUrl}
                        alt={`Contact QR code for ${profile.name}`}
                        width={120}
                        height={120}
                        unoptimized
                        className="h-24 w-24"
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <Badge variant="outline" className="font-mono text-[10px] uppercase">
                        Contact QR
                      </Badge>
                      <p className="font-heading text-sm font-semibold">{qrCaption}</p>
                      <p className={`text-[11px] leading-snug ${palette.muted}`}>
                        Point any phone camera to save phone, email &amp; links instantly.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <Button type="button" size="sm" onClick={downloadVCard} className="col-span-2">
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Save Contact (.vcf)
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => void handleShare()}>
                    <Share2 className="mr-1.5 h-3.5 w-3.5" />
                    Share
                  </Button>
                </div>

                <Button type="button" size="sm" variant="ghost" onClick={() => void copyCardLink()} className="w-full text-xs">
                  {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                  {copied ? "Contact Card Link Copied!" : "Copy Contact Card Link"}
                </Button>
              </CardContent>
            </Card>
          </HeroTiltCard>
        </div>
      </div>
    </PortfolioThemeWrapper>
  );
}
