"use client";

import { useEffect } from "react";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AnalyticsEvent } from "@/lib/analytics-store";

export function trackEvent(event: AnalyticsEvent) {
  const payload = JSON.stringify({ event });
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/analytics", blob);
    return;
  }
  void fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  });
}

export function ResumePdfButton({ href, label = "Resume PDF" }: { href: string; label?: string }) {
  return (
    <Button asChild variant="outline" size="sm">
      <a href={href} target="_blank" rel="noreferrer" onClick={() => trackEvent("resume_download")}>
        <FileDown className="mr-1.5 h-3.5 w-3.5" />
        {label}
      </a>
    </Button>
  );
}

export function AnalyticsTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("vk_portfolio_viewed")) return;
      sessionStorage.setItem("vk_portfolio_viewed", "1");
      trackEvent("view");
    } catch {
      trackEvent("view");
    }
  }, []);

  return null;
}
