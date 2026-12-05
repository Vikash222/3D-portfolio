"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PortfolioData, ReferralItem } from "@/lib/portfolio-schema";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function ReferralsPanel({ data, onChange }: Props) {
  const { referrals } = data;

  const updateReferral = (id: string, patch: Partial<ReferralItem>) =>
    onChange({
      ...data,
      referrals: referrals.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });

  const moveReferral = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= referrals.length) return;
    const copy = [...referrals];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange({ ...data, referrals: copy });
  };

  const addReferral = () =>
    onChange({
      ...data,
      referrals: [
        {
          id: `ref-${Date.now()}`,
          title: "New Referral Link",
          url: "https://",
          badge: "Bonus / Credits",
          description: "Share benefits or instructions for visitors using this referral link.",
        },
        ...referrals,
      ],
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {referrals.length} referral link(s). Visitors can view and copy them from the footer Referrals icon.
        </p>
        <Button type="button" onClick={addReferral}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Referral Link
        </Button>
      </div>

      {referrals.length === 0 ? (
        <Card className="py-10 text-center">
          <CardContent className="text-sm text-muted-foreground">
            No referral links added yet. Click &quot;Add Referral Link&quot; to publish your first referral.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {referrals.map((item, idx) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
                <CardTitle className="font-heading text-base">{item.title}</CardTitle>
                <div className="flex items-center gap-1">
                  <Button type="button" size="icon" variant="ghost" onClick={() => moveReferral(idx, -1)} disabled={idx === 0}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" onClick={() => moveReferral(idx, 1)} disabled={idx === referrals.length - 1}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => onChange({ ...data, referrals: referrals.filter((r) => r.id !== item.id) })}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Title</Label>
                    <Input value={item.title} onChange={(e) => updateReferral(item.id, { title: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Badge / Code (optional)</Label>
                    <Input
                      value={item.badge}
                      onChange={(e) => updateReferral(item.id, { badge: e.target.value })}
                      placeholder="e.g. $200 Credit / Code: VIKASH"
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Referral URL</Label>
                    <Input
                      value={item.url}
                      onChange={(e) => updateReferral(item.id, { url: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Description (optional)</Label>
                    <Textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) => updateReferral(item.id, { description: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
