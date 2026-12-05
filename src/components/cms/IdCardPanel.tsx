"use client";

import Link from "next/link";
import { BadgeCheck, ExternalLink } from "lucide-react";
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
              <BadgeCheck className="h-4 w-4 text-primary" />
              ID Card Visibility &amp; QR Controls
            </CardTitle>
            <CardDescription>Customize `/card` style, Contact QR behavior, and visible sections.</CardDescription>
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
                ["enabled", "Enable Public /card ID Route & Nav Link"],
                ["showPhoto", "Show Portrait Photo on Card"],
                ["showQr", "Show Scannable Contact QR Code"],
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
              <Label>ID Card Design Style</Label>
              <Select
                value={card.cardStyle}
                onValueChange={(v) => setCard("cardStyle", v as IdCardConfig["cardStyle"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="university-red">Classic University Red</SelectItem>
                  <SelectItem value="obsidian-gold">Obsidian &amp; Gold</SelectItem>
                  <SelectItem value="executive-slate">Executive Slate Blue</SelectItem>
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
                  <SelectItem value="portfolio">Main Portfolio URL</SelectItem>
                  <SelectItem value="card">This Digital ID Card (/card)</SelectItem>
                  <SelectItem value="resume">Synced Resume (/resume)</SelectItem>
                  <SelectItem value="custom">Custom URL</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {card.qrMode === "custom" && (
            <div className="space-y-1.5">
              <Label htmlFor="idc-cqr">Custom QR Target URL</Label>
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
          <CardTitle className="font-heading text-lg">Identity Card Fields (Only Selected Info)</CardTitle>
          <CardDescription>
            Card displays only Name (from Profile), Department, Course, Section &amp; Blood Group — no extra text.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="idc-logo">Top-Left Emblem Text</Label>
              <Input
                id="idc-logo"
                value={card.badgeLogoText}
                onChange={(e) => setCard("badgeLogoText", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idc-org">Header Organization Name</Label>
              <Input
                id="idc-org"
                value={card.orgName}
                onChange={(e) => setCard("orgName", e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="idc-sub">Header Sub-line / Address</Label>
              <Input
                id="idc-sub"
                value={card.orgSubtitle}
                onChange={(e) => setCard("orgSubtitle", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idc-dept">Department</Label>
              <Input
                id="idc-dept"
                value={card.department}
                onChange={(e) => setCard("department", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idc-course">Course</Label>
              <Input
                id="idc-course"
                value={card.course}
                onChange={(e) => setCard("course", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idc-sec">Section</Label>
              <Input
                id="idc-sec"
                value={card.section}
                onChange={(e) => setCard("section", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idc-bg">Blood Group</Label>
              <Input
                id="idc-bg"
                value={card.bloodGroup}
                onChange={(e) => setCard("bloodGroup", e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="idc-ph">Phone (Included inside Contact QR / .vcf only — hidden on card)</Label>
              <Input
                id="idc-ph"
                value={card.phone}
                onChange={(e) => setCard("phone", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
