"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    fetch("/api/health", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "Root Layout Crash",
        message: error.message || "Unhandled root error",
        path: typeof window !== "undefined" ? window.location.pathname : "/",
      }),
      keepalive: true,
    }).catch(() => {});
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#08090d] p-6 font-sans text-[#f5f2ea]">
        <div className="max-w-sm space-y-4 rounded-2xl border border-[#d4af37]/30 bg-[#10131b] p-6 text-center">
          <h2 className="text-lg font-bold">Application Error</h2>
          <p className="text-xs text-[#9ba3b4]">
            A critical error occurred and an alert has been dispatched.
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[#d4af37] px-4 py-2 text-xs font-semibold text-[#08090d]"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
