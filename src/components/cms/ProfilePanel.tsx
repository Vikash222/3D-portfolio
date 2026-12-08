"use client";

import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { PortfolioData } from "@/lib/portfolio-schema";
import { HeroMetricsCard } from "./HeroMetricsCard";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function ProfilePanel({ data, onChange }: Props) {
  const { profile, media } = data;
  const portraits = media.filter((m) => m.kind === "portrait" || m.kind === "project");
  const docs = media.filter((m) => m.kind === "document");

  const setField = <K extends keyof PortfolioData["profile"]>(
    key: K,
    value: PortfolioData["profile"][K],
  ) => onChange({ ...data, profile: { ...profile, [key]: value } });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <HeroMetricsCard data={data} onChange={onChange} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Identity & Contact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Full Name</Label>
              <Input id="p-name" value={profile.name} onChange={(e) => setField("name", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-loc">Location</Label>
              <Input id="p-loc" value={profile.location} onChange={(e) => setField("location", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-role">Role Headline (separated by |)</Label>
            <Input id="p-role" value={profile.roleLine} onChange={(e) => setField("roleLine", e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-email">Email</Label>
              <Input id="p-email" type="email" value={profile.email} onChange={(e) => setField("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-web">Website URL</Label>
              <Input id="p-web" value={profile.website} onChange={(e) => setField("website", e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-gh">GitHub URL</Label>
              <Input id="p-gh" value={profile.github} onChange={(e) => setField("github", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-li">LinkedIn URL</Label>
              <Input id="p-li" value={profile.linkedin} onChange={(e) => setField("linkedin", e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-obj">Career Objective / Bio</Label>
            <Textarea
              id="p-obj"
              rows={4}
              value={profile.careerObjective}
              onChange={(e) => setField("careerObjective", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Availability, Portraits & Resume</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div>
              <Label htmlFor="p-avail">Show Availability Badge</Label>
              <p className="text-xs text-muted-foreground">Displays live status pill in hero</p>
            </div>
            <Switch
              id="p-avail"
              checked={profile.isAvailable}
              onCheckedChange={(v) => setField("isAvailable", v)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-avail-text">Availability Label</Label>
            <Input
              id="p-avail-text"
              value={profile.availabilityText}
              onChange={(e) => setField("availabilityText", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Navbar Brand Logo Image</Label>
            <div className="flex items-center gap-3">
              {profile.logoUrl ? (
                <Image
                  src={profile.logoUrl}
                  alt="Navbar Brand Logo"
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full border border-primary/50 bg-black object-cover object-top"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-primary font-mono text-xs font-bold text-primary-foreground">
                  VK
                </div>
              )}
              <Select
                value={profile.logoUrl || "__monogram__"}
                onValueChange={(v) => setField("logoUrl", v === "__monogram__" ? "" : v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__monogram__">Monogram Text Only</SelectItem>
                  {portraits.map((item) => (
                    <SelectItem key={item.id} value={item.url}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {(
            [
              ["heroPortrait", "Hero Portrait"],
              ["aboutPortrait", "About / Leadership Portrait"],
              ["contactPortrait", "Contact Card Portrait"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label>{label}</Label>
              <div className="flex items-center gap-3">
                <Image
                  src={profile[key]}
                  alt={label}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-lg border border-border bg-black object-cover"
                />
                <Select value={profile[key]} onValueChange={(v) => setField(key, v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {portraits.map((item) => (
                      <SelectItem key={item.id} value={item.url}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
          <div className="space-y-1.5">
            <Label htmlFor="p-resume">Resume PDF URL</Label>
            <Input
              id="p-resume"
              value={profile.resumeUrl}
              onChange={(e) => setField("resumeUrl", e.target.value)}
            />
            {docs.length > 0 && (
              <Select value={profile.resumeUrl} onValueChange={(v) => setField("resumeUrl", v)}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Pick uploaded PDF" />
                </SelectTrigger>
                <SelectContent>
                  {docs.map((doc) => (
                    <SelectItem key={doc.id} value={doc.url}>
                      {doc.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
