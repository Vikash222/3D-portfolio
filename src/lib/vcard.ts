import type { PortfolioData } from "./portfolio-schema";
import { normalizeExternalUrl } from "./url";

function escapeVCard(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

export function buildVCardString(data: PortfolioData, baseUrl: string): string {
  const { profile, idCard } = data;
  const siteUrl = normalizeExternalUrl(profile.website) || baseUrl;
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCard(profile.name)}`,
    `TITLE:${escapeVCard(idCard?.designation || profile.roleLine)}`,
    ...(idCard?.orgName ? [`ORG:${escapeVCard(idCard.orgName)}`] : []),
    ...(idCard?.phone?.trim() ? [`TEL;TYPE=CELL:${idCard.phone.trim()}`] : []),
    `EMAIL;TYPE=INTERNET:${profile.email}`,
    ...(siteUrl ? [`URL:${siteUrl}`] : []),
    ...(profile.github ? [`URL;TYPE=GitHub:${normalizeExternalUrl(profile.github)}`] : []),
    ...(profile.linkedin ? [`URL;TYPE=LinkedIn:${normalizeExternalUrl(profile.linkedin)}`] : []),
    `ADR;TYPE=HOME:;;${escapeVCard(profile.location)};;;;`,
    `NOTE:${escapeVCard(profile.availabilityText)}`,
    "END:VCARD",
  ].join("\r\n");
}

export function resolveCardQrPayload(data: PortfolioData, baseUrl: string): { payload: string; caption: string } {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const mode = data.idCard?.qrMode ?? "portfolio";

  if (mode === "card") {
    return { payload: `${cleanBase}/card`, caption: "Scan QR to verify live digital ID card" };
  }
  if (mode === "resume") {
    return { payload: `${cleanBase}/resume`, caption: "Scan QR to open synced developer resume" };
  }
  if (mode === "vcard") {
    return { payload: buildVCardString(data, cleanBase), caption: "Scan QR to save contact directly to phone" };
  }
  if (mode === "custom") {
    const custom = normalizeExternalUrl(data.idCard?.customQrUrl ?? "");
    if (custom) {
      return { payload: custom, caption: `Scan QR to open ${custom.replace(/^https?:\/\//, "")}` };
    }
  }
  return { payload: cleanBase, caption: `Scan QR to open ${cleanBase.replace(/^https?:\/\//, "")}` };
}
