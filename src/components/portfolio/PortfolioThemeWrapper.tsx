"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { resolveThemeTokens, type ThemePresetId } from "@/lib/themes";

interface PortfolioThemeWrapperProps {
  theme: PortfolioData["theme"];
  children: ReactNode;
}

export function PortfolioThemeWrapper({ theme, children }: PortfolioThemeWrapperProps) {
  const [overridePreset, setOverridePreset] = useState<ThemePresetId | null>(null);

  useEffect(() => {
    const onTheme = (ev: Event) => {
      const detail = (ev as CustomEvent<{ presetId?: ThemePresetId | null }>).detail;
      if (detail && "presetId" in detail) {
        setOverridePreset(detail.presetId ?? null);
      }
    };
    window.addEventListener("portfolio:agent-theme", onTheme);
    return () => window.removeEventListener("portfolio:agent-theme", onTheme);
  }, []);

  const activePreset = overridePreset ?? theme.presetId;
  const activeAccent = overridePreset ? "" : theme.customAccent;
  const t = resolveThemeTokens(activePreset, activeAccent);

  const vars = useMemo<Record<string, string>>(
    () => ({
      "--background": t.bg,
      "--foreground": t.text,
      "--card": t.surface,
      "--card-foreground": t.text,
      "--popover": t.surfaceElevated,
      "--popover-foreground": t.text,
      "--primary": t.accent,
      "--primary-foreground": t.accentForeground,
      "--secondary": t.surfaceElevated,
      "--secondary-foreground": t.text,
      "--muted": t.surfaceElevated,
      "--muted-foreground": t.muted,
      "--accent": t.surfaceElevated,
      "--accent-foreground": t.text,
      "--border": t.border,
      "--input": t.border,
      "--ring": t.accent,
      "--p-grid": t.isDark ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)",
    }),
    [t],
  );

  // Sync tokens onto :root so portal overlays (Dialogs/Selects) and body background match CMS themes
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(vars)) {
      root.style.setProperty(k, v);
    }
    root.classList.toggle("dark", t.isDark);
    return () => {
      for (const k of Object.keys(vars)) {
        root.style.removeProperty(k);
      }
      root.classList.remove("dark");
    };
  }, [vars, t.isDark]);

  return (
    <div
      style={vars as CSSProperties}
      className={`${t.isDark ? "dark" : ""} min-h-screen bg-background text-foreground transition-colors duration-300 selection:bg-primary selection:text-primary-foreground`}
    >
      {children}
    </div>
  );
}
