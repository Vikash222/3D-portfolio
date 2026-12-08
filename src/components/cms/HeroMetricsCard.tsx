"use client";

import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { PortfolioData } from "@/lib/portfolio-schema";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function HeroMetricsCard({ data, onChange }: Props) {
  const { metrics, sections } = data;

  const updateMetric = (id: string, field: "value" | "label", val: string) =>
    onChange({
      ...data,
      metrics: metrics.map((m) => (m.id === id ? { ...m, [field]: val } : m)),
    });

  const moveMetric = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= metrics.length) return;
    const copy = [...metrics];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange({ ...data, metrics: copy });
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="font-heading text-lg">Hero Stat Cards</CardTitle>
          <Badge variant="secondary">{metrics.length}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs">
            <span>Show on Site</span>
            <Switch
              checked={sections.showMetrics}
              onCheckedChange={(v) =>
                onChange({ ...data, sections: { ...sections, showMetrics: v } })
              }
            />
          </label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...data,
                metrics: [...metrics, { id: `m-${Date.now()}`, value: "10+", label: "New Stat" }],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Stat
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m, idx) => (
          <div key={m.id} className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="font-mono text-[11px] text-muted-foreground">#{idx + 1}</span>
              <div className="flex items-center gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={() => moveMetric(idx, -1)}
                  disabled={idx === 0}
                  title="Move Left"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={() => moveMetric(idx, 1)}
                  disabled={idx === metrics.length - 1}
                  title="Move Right"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={() =>
                    onChange({ ...data, metrics: metrics.filter((x) => x.id !== m.id) })
                  }
                  title="Remove Stat"
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Stat Value</Label>
              <Input
                value={m.value}
                onChange={(e) => updateMetric(m.id, "value", e.target.value)}
                className="font-heading font-bold"
                placeholder="20+"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Label</Label>
              <Input
                value={m.label}
                onChange={(e) => updateMetric(m.id, "label", e.target.value)}
                placeholder="Production Apps Shipped"
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
