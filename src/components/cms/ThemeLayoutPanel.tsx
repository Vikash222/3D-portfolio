"use client";

import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { THEME_PRESETS, type ThemePresetId } from "@/lib/themes";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

const SECTION_LABELS: Array<[keyof PortfolioData["sections"], string]> = [
  ["showMetrics", "Hero Metric Cards"],
  ["showProjects", "Projects & Repositories"],
  ["showSkills", "Technical Stack Matrix"],
  ["showAbout", "About Portrait & Bio Column"],
  ["showEducation", "Education Card"],
  ["showAchievements", "Training, Leadership & Honors"],
  ["showContact", "Contact Spotlight Card"],
  ["showWelcomeLoader", "5.5s Multilingual Welcome Intro Loader"],
  ["showAiAssistant", "Draggable Voice & Text AI Assistant"],
  ["showGitHubStats", "Live GitHub Stats & Contribution Heatmap"],
  ["syncGithubProjects", "Auto-Sync Projects Directly from GitHub"],
];

export function ThemeLayoutPanel({ data, onChange }: Props) {
  const { theme, sections, metrics, seo, media } = data;
  const images = media.filter((m) => m.kind !== "document");

  const setTheme = <K extends keyof PortfolioData["theme"]>(
    key: K,
    value: PortfolioData["theme"][K],
  ) => onChange({ ...data, theme: { ...theme, [key]: value } });

  const setSeo = <K extends keyof PortfolioData["seo"]>(
    key: K,
    value: PortfolioData["seo"][K],
  ) => onChange({ ...data, seo: { ...seo, [key]: value } });

  const setSection = (key: keyof PortfolioData["sections"], value: boolean) =>
    onChange({ ...data, sections: { ...sections, [key]: value } });

  const updateMetric = (id: string, field: "value" | "label", val: string) =>
    onChange({
      ...data,
      metrics: metrics.map((m) => (m.id === id ? { ...m, [field]: val } : m)),
    });

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Color Theme Presets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((id) => {
                const preset = THEME_PRESETS[id];
                const active = theme.presetId === id;
                return (
                  <Button
                    key={id}
                    type="button"
                    variant={active ? "default" : "outline"}
                    onClick={() => setTheme("presetId", id)}
                    className="h-auto flex-col items-start gap-2 p-3 text-left whitespace-normal"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="h-4 w-4 rounded-full border border-border ring-1 ring-black/20" style={{ background: preset.bg }} />
                      <span className="h-4 w-4 rounded-full border border-border ring-1 ring-black/20" style={{ background: preset.surface }} />
                      <span className="h-4 w-4 rounded-full border border-border ring-1 ring-black/20" style={{ background: preset.accent }} />
                    </div>
                    <span className="text-xs font-semibold leading-snug">{preset.name}</span>
                  </Button>
                );
              })}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="custom-accent">Custom Accent Color (optional)</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick custom accent color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(theme.customAccent) ? theme.customAccent : THEME_PRESETS[theme.presetId].accent}
                  onChange={(e) => setTheme("customAccent", e.target.value.toUpperCase())}
                  className="h-9 w-11 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
                />
                <Input
                  id="custom-accent"
                  value={theme.customAccent}
                  onChange={(e) => setTheme("customAccent", e.target.value)}
                  placeholder="#D4AF37 (leave empty for preset accent)"
                />
                {theme.customAccent && (
                  <Button type="button" variant="outline" onClick={() => setTheme("customAccent", "")}>
                    Clear
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Click a preset or pick any color, then click Save &amp; Publish above to apply live.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hero-badge">Hero Portrait Floating Badge</Label>
              <Input
                id="hero-badge"
                value={theme.heroBadge}
                onChange={(e) => setTheme("heroBadge", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="footer-text">Footer Copyright / Tagline</Label>
              <Input
                id="footer-text"
                value={theme.footerText}
                onChange={(e) => setTheme("footerText", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Section Visibility Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {SECTION_LABELS.map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                <Label htmlFor={`sec-${key}`} className="cursor-pointer font-medium">
                  {label}
                </Label>
                <Switch
                  id={`sec-${key}`}
                  checked={sections[key]}
                  onCheckedChange={(v) => setSection(key, v)}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading text-lg">Hero Metric Highlights</CardTitle>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...data,
                metrics: [...metrics, { id: `m-${Date.now()}`, value: "10+", label: "New Metric" }],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Metric
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.id} className="space-y-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <Input
                  value={m.value}
                  onChange={(e) => updateMetric(m.id, "value", e.target.value)}
                  className="font-heading font-bold"
                  placeholder="20+"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => onChange({ ...data, metrics: metrics.filter((x) => x.id !== m.id) })}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <Input
                value={m.label}
                onChange={(e) => updateMetric(m.id, "label", e.target.value)}
                placeholder="Label"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="font-heading text-lg">SEO &amp; Social Link Preview (OpenGraph)</CardTitle>
          <Button asChild type="button" size="sm" variant="outline">
            <a href={seo.ogImageUrl || "/api/og"} target="_blank" rel="noreferrer">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              Preview OG Card
            </a>
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="seo-title">Meta / Share Title</Label>
              <Input id="seo-title" value={seo.title} onChange={(e) => setSeo("title", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="seo-desc">Meta Description</Label>
              <Textarea id="seo-desc" rows={3} value={seo.description} onChange={(e) => setSeo("description", e.target.value)} />
            </div>
          </div>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="seo-kw">SEO Keywords</Label>
              <Input id="seo-kw" value={seo.keywords} onChange={(e) => setSeo("keywords", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="seo-gsc">Google Search Console Verification Code</Label>
              <Input
                id="seo-gsc"
                value={seo.googleVerificationCode ?? ""}
                onChange={(e) => setSeo("googleVerificationCode", e.target.value)}
                placeholder="Paste meta tag content token from Search Console"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Social Share Image (OpenGraph)</Label>
              <Select
                value={seo.ogImageUrl || "__auto__"}
                onValueChange={(v) => setSeo("ogImageUrl", v === "__auto__" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__auto__">Auto-Generated Dynamic OG Card (/api/og)</SelectItem>
                  {images.map((img) => (
                    <SelectItem key={img.id} value={img.url}>
                      {img.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-lg border border-border bg-background/60 p-3 text-xs">
              <p className="font-semibold text-foreground">{seo.title}</p>
              <p className="mt-1 line-clamp-2 text-muted-foreground">{seo.description}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
