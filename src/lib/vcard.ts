import type { PortfolioData } from "./portfolio-schema";
import { normalizeExternalUrl } from "./url";

function escapeVCard(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

export function buildVCardString(data: PortfolioData, baseUrl: string): string {
  const { profile, idCard } = data;
  const siteUrl = normalizeExternalUrl(profile.website) || baseUrl;
  const title = [idCard?.course, idCard?.department].filter(Boolean).join(" · ") || profile.roleLine;
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCard(profile.name)}`,
    `TITLE:${escapeVCard(title)}`,
    ...(idCard?.orgName ? [`ORG:${escapeVCard(idCard.orgName)}`] : []),
    ...(idCard?.phone?.trim() ? [`TEL;TYPE=CELL:${idCard.phone.trim()}`] : []),
    `EMAIL;TYPE=INTERNET:${profile.email}`,
    ...(siteUrl ? [`URL:${siteUrl}`] : []),
    ...(profile.github ? [`URL;TYPE=GitHub:${normalizeExternalUrl(profile.github)}`] : []),
    ...(profile.linkedin ? [`URL;TYPE=LinkedIn:${normalizeExternalUrl(profile.linkedin)}`] : []),
    `ADR;TYPE=HOME:;;${escapeVCard(profile.location)};;;;`,
    "END:VCARD",
  ].join("\r\n");
}

export function resolveCardQrPayload(data: PortfolioData, baseUrl: string): { payload: string; caption: string } {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const mode = data.idCard?.qrMode ?? "vcard";

  if (mode === "vcard") {
    return { payload: buildVCardString(data, cleanBase), caption: "SCAN FOR CONTACT" };
  }
  if (mode === "card") {
    return { payload: `${cleanBase}/card`, caption: "SCAN FOR ID CARD" };
  }
  if (mode === "resume") {
    return { payload: `${cleanBase}/resume`, caption: "SCAN FOR RESUME" };
  }
  if (mode === "custom") {
    const custom = normalizeExternalUrl(data.idCard?.customQrUrl ?? "");
    if (custom) {
      return { payload: custom, caption: "SCAN QR LINK" };
    }
  }
  return { payload: cleanBase, caption: "SCAN FOR PORTFOLIO" };
}
