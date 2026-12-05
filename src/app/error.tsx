"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  useEffect(() => {
    fetch("/api/health", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "Page Crash",
        message: error.message || "Unhandled page error",
        path: window.location.pathname,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [error]);

  return (
    <div className="dark flex min-h-screen items-center justify-center bg-[#08090d] p-4 text-[#f5f2ea]">
      <Card className="w-full max-w-md border-primary/30 bg-[#10131b] text-center">
        <CardHeader className="items-center space-y-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <CardTitle className="font-heading text-xl">Something went wrong</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            An unexpected error occurred. The admin has been alerted automatically.
          </p>
          <div className="flex justify-center gap-2">
            <Button type="button" size="sm" onClick={reset}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Try Again
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => router.push("/")}>
              Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
