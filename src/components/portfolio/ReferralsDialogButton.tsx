"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Gift } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ReferralItem } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";

export function ReferralsDialogButton({ referrals }: { referrals: ReferralItem[] }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyLink = async (id: string, url: string) => {
    await navigator.clipboard.writeText(normalizeExternalUrl(url));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="h-auto gap-1 px-1.5 py-0.5 text-xs font-normal text-muted-foreground hover:bg-transparent hover:text-primary"
          title="Referral Links"
        >
          <Gift className="h-3.5 w-3.5" />
          <span>Referrals</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="border-border bg-card text-card-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-xl">
            <Gift className="h-5 w-5 text-primary" />
            Referral &amp; Partner Links
          </DialogTitle>
          <DialogDescription>
            Curated tools, hosting, and partner referral links shared by Vikash.
          </DialogDescription>
        </DialogHeader>
        {referrals.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No referral links published yet.
          </p>
        ) : (
          <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
            {referrals.map((item) => (
              <Card key={item.id} className="border-border bg-background/60">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="font-heading text-base">{item.title}</CardTitle>
                  {item.badge && (
                    <Badge variant="secondary" className="font-mono text-[11px] text-primary">
                      {item.badge}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  {item.description && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <a href={normalizeExternalUrl(item.url)} target="_blank" rel="noreferrer">
                        <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                        Open Link
                      </a>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void copyLink(item.id, item.url)}
                    >
                      {copiedId === item.id ? (
                        <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {copiedId === item.id ? "Copied" : "Copy Link"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
