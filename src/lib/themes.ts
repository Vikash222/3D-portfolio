export type ThemePresetId =
  | "obsidian-gold"
  | "royal-amber"
  | "emerald-platinum"
  | "ivory-bronze"
  | "white-black";

export interface ThemeTokens {
  id: ThemePresetId;
  name: string;
  description: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  muted: string;
  accent: string;
  accentForeground: string;
  border: string;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemeTokens> = {
  "obsidian-gold": {
    id: "obsidian-gold",
    name: "Midnight Obsidian & Champagne Gold",
    description: "Deep obsidian canvas with warm champagne gold accents.",
    isDark: true,
    bg: "#08090D",
    surface: "#10131B",
    surfaceElevated: "#161B26",
    text: "#F5F2EA",
    muted: "#9BA3B4",
    accent: "#D4AF37",
    accentForeground: "#08090D",
    border: "rgba(212, 175, 55, 0.2)",
  },
  "royal-amber": {
    id: "royal-amber",
    name: "Royal Navy & Warm Amber",
    description: "Deep midnight navy paired with crisp brushed amber.",
    isDark: true,
    bg: "#070D1A",
    surface: "#0F182D",
    surfaceElevated: "#16233E",
    text: "#F3F6FC",
    muted: "#94A3B8",
    accent: "#F59E0B",
    accentForeground: "#070D1A",
    border: "rgba(245, 158, 11, 0.22)",
  },
  "emerald-platinum": {
    id: "emerald-platinum",
    name: "Emerald Slate & Platinum",
    description: "Dark emerald-charcoal tones with vivid mint-platinum highlights.",
    isDark: true,
    bg: "#071110",
    surface: "#0D1C1A",
    surfaceElevated: "#132825",
    text: "#F0F7F5",
    muted: "#8BA9A3",
    accent: "#34D399",
    accentForeground: "#071110",
    border: "rgba(52, 211, 153, 0.22)",
  },
  "ivory-bronze": {
    id: "ivory-bronze",
    name: "Editorial Ivory & Burnished Bronze",
    description: "Warm gallery ivory light theme with burnished bronze accents.",
    isDark: false,
    bg: "#FAF8F4",
    surface: "#FFFFFF",
    surfaceElevated: "#F2EDE3",
    text: "#171411",
    muted: "#625B52",
    accent: "#9A6B24",
    accentForeground: "#FFFFFF",
    border: "rgba(154, 107, 36, 0.22)",
  },
  "white-black": {
    id: "white-black",
    name: "Pure White & Jet Black",
    description: "High-contrast crisp white canvas with pure black ink and monochrome lines.",
    isDark: false,
    bg: "#FFFFFF",
    surface: "#F6F6F7",
    surfaceElevated: "#ECECEE",
    text: "#09090B",
    muted: "#52525B",
    accent: "#09090B",
    accentForeground: "#FFFFFF",
    border: "rgba(9, 9, 11, 0.16)",
  },
};

export function resolveThemeTokens(
  presetId: ThemePresetId,
  customAccent?: string,
): ThemeTokens {
  const base = THEME_PRESETS[presetId] ?? THEME_PRESETS["obsidian-gold"];
  const validHex =
    customAccent && /^#[0-9A-Fa-f]{6}$/.test(customAccent.trim())
      ? customAccent.trim()
      : null;
  if (!validHex) return base;
  const r = parseInt(validHex.slice(1, 3), 16);
  const g = parseInt(validHex.slice(3, 5), 16);
  const b = parseInt(validHex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return {
    ...base,
    accent: validHex,
    accentForeground: luminance > 0.62 ? "#08090D" : "#FFFFFF",
    border: `rgba(${r}, ${g}, ${b}, 0.24)`,
  };
}
