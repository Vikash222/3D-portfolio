"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  Check,
  Copy,
  Download,
  FileText,
  FolderGit2,
  Globe,
  Mail,
  MapPin,
  Share2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { HeroTiltCard } from "./HeroTiltCard";
import { ParticleMeshCanvas } from "./ParticleMeshCanvas";
import { PortfolioThemeWrapper } from "./PortfolioThemeWrapper";

function escapeVCard(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function downloadVCard(data: PortfolioData, fallbackUrl: string) {
  const { profile } = data;
  const siteUrl = normalizeExternalUrl(profile.website) || fallbackUrl;
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCard(profile.name)}`,
    `TITLE:${escapeVCard(profile.roleLine)}`,
    `EMAIL;TYPE=INTERNET:${profile.email}`,
    ...(siteUrl ? [`URL:${siteUrl}`] : []),
    ...(profile.github ? [`URL;TYPE=GitHub:${normalizeExternalUrl(profile.github)}`] : []),
    ...(profile.linkedin ? [`URL;TYPE=LinkedIn:${normalizeExternalUrl(profile.linkedin)}`] : []),
    `ADR;TYPE=HOME:;;${escapeVCard(profile.location)};;;;`,
    `NOTE:${escapeVCard(profile.availabilityText)}`,
    "END:VCARD",
  ].join("\r\n");

  const blob = new Blob([lines], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${profile.name.toLowerCase().replace(/\s+/g, "-")}.vcf`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DigitalCardView({ data, qrDataUrl, shareUrl }: { data: PortfolioData; qrDataUrl: string; shareUrl: string }) {
  const { profile, theme } = data;
  const [copied, setCopied] = useState(false);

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
        await navigator.share({
          title: `${profile.name} — Digital Visiting Card`,
          text: `${profile.name} (${profile.roleLine})`,
          url: target,
        });
        return;
      } catch {
        // Fall back to clipboard copy if user dismissed native share
      }
    }
    await copyCardLink();
  };

  return (
    <PortfolioThemeWrapper theme={theme}>
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-architectural-grid px-4 py-10">
        <ParticleMeshCanvas />

        <div className="relative z-10 w-full max-w-md space-y-5">
          <div className="flex items-center justify-between">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back to Portfolio
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/resume">
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Resume
              </Link>
            </Button>
          </div>

          <HeroTiltCard maxDeg={8}>
            <Card className="overflow-hidden rounded-3xl border-primary/40 bg-card/95 shadow-2xl backdrop-blur-xl">
              <CardContent className="space-y-6 p-6">
                <div className="flex items-center gap-4">
                  <Image
                    src={profile.logoUrl || profile.heroPortrait}
                    alt={profile.name}
                    width={72}
                    height={72}
                    className="h-18 w-18 rounded-2xl border-2 border-primary/70 bg-black object-cover object-top shadow-lg"
                  />
                  <div className="min-w-0 space-y-1">
                    {profile.isAvailable && (
                      <Badge variant="outline" className="border-primary/40 bg-primary/10 px-2 py-0 text-[10px]">
                        <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        Open for Opportunities
                      </Badge>
                    )}
                    <h1 className="truncate font-heading text-2xl font-extrabold tracking-tight">{profile.name}</h1>
                    <p className="line-clamp-2 text-xs leading-relaxed text-primary">{profile.roleLine}</p>
                    <p className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                      <MapPin className="h-3 w-3 text-primary" />
                      {profile.location}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-center rounded-2xl border border-border bg-background/70 p-4 text-center">
                  <div className="rounded-xl bg-white p-2.5 shadow-md">
                    <Image
                      src={qrDataUrl}
                      alt={`QR code for ${profile.name} portfolio`}
                      width={168}
                      height={168}
                      unoptimized
                      className="h-40 w-40"
                    />
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                    Scan QR to open {shareUrl.replace(/^https?:\/\//, "")}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <a
                    href={`mailto:${profile.email}`}
                    className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2.5 hover:border-primary/50 hover:text-primary"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">{profile.email}</span>
                  </a>
                  {profile.website && (
                    <a
                      href={normalizeExternalUrl(profile.website)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2.5 hover:border-primary/50 hover:text-primary"
                    >
                      <Globe className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">{profile.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  )}
                  {profile.github && (
                    <a
                      href={normalizeExternalUrl(profile.github)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2.5 hover:border-primary/50 hover:text-primary"
                    >
                      <FolderGit2 className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">GitHub</span>
                    </a>
                  )}
                  {profile.linkedin && (
                    <a
                      href={normalizeExternalUrl(profile.linkedin)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2.5 hover:border-primary/50 hover:text-primary"
                    >
                      <Briefcase className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">LinkedIn</span>
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => downloadVCard(data, shareUrl)}
                    className="col-span-2"
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Save Contact (.vcf)
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => void handleShare()} title="Share card">
                    <Share2 className="mr-1.5 h-3.5 w-3.5" />
                    Share
                  </Button>
                </div>

                <Button type="button" size="sm" variant="ghost" onClick={() => void copyCardLink()} className="w-full text-xs">
                  {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                  {copied ? "Card Link Copied!" : "Copy Digital Card URL"}
                </Button>
              </CardContent>
            </Card>
          </HeroTiltCard>
        </div>
      </div>
    </PortfolioThemeWrapper>
  );
}
