"use client";

import Link from "next/link";
import { Contact, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_ID_CARD, type IdCardConfig, type PortfolioData } from "@/lib/portfolio-schema";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function IdCardPanel({ data, onChange }: Props) {
  const card = { ...DEFAULT_ID_CARD, ...data.idCard };

  const setCard = <K extends keyof IdCardConfig>(key: K, value: IdCardConfig[K]) =>
    onChange({ ...data, idCard: { ...card, [key]: value } });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 font-heading text-lg">
              <Contact className="h-4 w-4 text-primary" />
              Contact Card Visibility &amp; QR
            </CardTitle>
            <CardDescription>Control `/card` appearance, QR contact mode, and visible info.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/card" target="_blank">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              Preview /card
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 rounded-lg border border-border p-3">
            {(
              [
                ["enabled", "Enable Public /card Contact Card & Nav Link"],
                ["showPhoto", "Show Profile Avatar"],
                ["showQr", "Show Scannable Contact QR Code"],
                ["showPhone", "Show Phone & WhatsApp Buttons"],
                ["showEmail", "Show Email Button"],
                ["showLinks", "Show Website, GitHub & LinkedIn Links"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between">
                <Label htmlFor={`idc-${key}`} className="text-sm font-normal">
                  {label}
                </Label>
                <Switch
                  id={`idc-${key}`}
                  checked={card[key]}
                  onCheckedChange={(v) => setCard(key, v)}
                />
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Card Theme</Label>
              <Select
                value={card.cardStyle}
                onValueChange={(v) => setCard("cardStyle", v as IdCardConfig["cardStyle"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="obsidian-gold">Obsidian &amp; Gold</SelectItem>
                  <SelectItem value="emerald-platinum">Emerald Platinum</SelectItem>
                  <SelectItem value="ivory-clean">Minimal Ivory</SelectItem>
                  <SelectItem value="white-black">Pure White &amp; Black</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>QR Code Encodes</Label>
              <Select
                value={card.qrMode}
                onValueChange={(v) => setCard("qrMode", v as IdCardConfig["qrMode"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vcard">Direct Contact Save (vCard QR)</SelectItem>
                  <SelectItem value="portfolio">Portfolio Website</SelectItem>
                  <SelectItem value="card">This Contact Card (/card)</SelectItem>
                  <SelectItem value="resume">Synced Resume (/resume)</SelectItem>
                  <SelectItem value="custom">Custom URL</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {card.qrMode === "custom" && (
            <div className="space-y-1.5">
              <Label htmlFor="idc-cqr">Custom QR URL</Label>
              <Input
                id="idc-cqr"
                value={card.customQrUrl}
                onChange={(e) => setCard("customQrUrl", e.target.value)}
                placeholder="https://github.com/Vikash222"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Contact Details on Card</CardTitle>
          <CardDescription>
            Name, email, location, website, GitHub &amp; LinkedIn automatically sync from Profile &amp; Portraits.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="idc-head">Role / Headline</Label>
            <Input
              id="idc-head"
              value={card.headline}
              onChange={(e) => setCard("headline", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="idc-tag">Short Contact Tagline</Label>
            <Textarea
              id="idc-tag"
              rows={2}
              value={card.tagline}
              onChange={(e) => setCard("tagline", e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="idc-ph">Phone Number</Label>
              <Input
                id="idc-ph"
                value={card.phone}
                onChange={(e) => setCard("phone", e.target.value)}
                placeholder="+91 7493929836"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idc-wa">WhatsApp Number</Label>
              <Input
                id="idc-wa"
                value={card.whatsapp}
                onChange={(e) => setCard("whatsapp", e.target.value)}
                placeholder="+91 7493929836"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
