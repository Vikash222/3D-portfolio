"use client";

import { useState } from "react";
import { Eye, FileDown, FolderGit2, Mail, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AnalyticsData } from "@/lib/analytics-store";

interface Props {
  analytics: AnalyticsData;
  onChange: (next: AnalyticsData) => void;
}

export function AnalyticsSummaryCard({ analytics, onChange }: Props) {
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/analytics", { method: "DELETE" });
      if (res.ok) {
        const body = (await res.json()) as { data: AnalyticsData };
        onChange(body.data);
      }
    } finally {
      setResetting(false);
    }
  };

  const stats = [
    { label: "Portfolio Views", value: analytics.pageViews, icon: Eye },
    { label: "Resume Downloads", value: analytics.resumeDownloads, icon: FileDown },
    { label: "Project Clicks", value: analytics.projectClicks, icon: FolderGit2 },
    { label: "Inbox Submissions", value: analytics.contactSubmits, icon: Mail },
  ];

  return (
    <div className="mb-6 space-y-2">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Live Portfolio Analytics
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={handleReset} disabled={resetting}>
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Reset Counters
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="border-border bg-card/70">
            <CardContent className="flex items-center justify-between gap-2 p-3.5 sm:p-4">
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 font-heading text-2xl font-bold text-primary">{value}</p>
              </div>
              <Icon className="h-5 w-5 shrink-0 text-primary/70" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
