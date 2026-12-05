import fs from "node:fs/promises";
import path from "node:path";
import type { Client } from "@libsql/client/http";
import { z } from "zod";
import { getKvJson, getTursoClient, isTursoEnabled, setKvJson } from "./turso";

export const analyticsEventSchema = z.enum([
  "view",
  "resume_download",
  "project_click",
  "contact_submit",
]);

export const dailyEntrySchema = z.object({
  views: z.number().int().nonnegative(),
  downloads: z.number().int().nonnegative(),
});

export const analyticsSchema = z.object({
  pageViews: z.number().int().nonnegative(),
  resumeDownloads: z.number().int().nonnegative(),
  projectClicks: z.number().int().nonnegative(),
  contactSubmits: z.number().int().nonnegative(),
  lastUpdatedAt: z.string(),
  daily: z.record(z.string(), dailyEntrySchema),
});

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>;
export type AnalyticsData = z.infer<typeof analyticsSchema>;

const DEFAULT_ANALYTICS_PATH = path.join(process.cwd(), "data", "analytics.json");
const KV_KEY = "analytics";

export const EMPTY_ANALYTICS: AnalyticsData = {
  pageViews: 0,
  resumeDownloads: 0,
  projectClicks: 0,
  contactSubmits: 0,
  lastUpdatedAt: "",
  daily: {},
};

export async function readAnalytics(filePath?: string, db?: Client): Promise<AnalyticsData> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    const raw = await getKvJson<unknown>(KV_KEY, client);
    if (raw) {
      const parsed = analyticsSchema.safeParse(raw);
      if (parsed.success) return parsed.data;
    }
    return { ...EMPTY_ANALYTICS, daily: {} };
  }

  const target = filePath ?? DEFAULT_ANALYTICS_PATH;
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ target, "utf8");
    const parsed = analyticsSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Return empty defaults before first event
  }
  return { ...EMPTY_ANALYTICS, daily: {} };
}

async function writeAnalytics(
  data: AnalyticsData,
  filePath?: string,
  db?: Client,
): Promise<void> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await setKvJson(KV_KEY, data, client);
    return;
  }
  const target = filePath ?? DEFAULT_ANALYTICS_PATH;
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, target);
}

export async function trackAnalyticsEvent(
  event: AnalyticsEvent,
  filePath?: string,
  dateKey = new Date().toISOString().slice(0, 10),
  db?: Client,
): Promise<AnalyticsData> {
  const current = await readAnalytics(filePath, db);
  const day = current.daily[dateKey] ?? { views: 0, downloads: 0 };
  const nextDaily: AnalyticsData["daily"] = {
    ...current.daily,
    [dateKey]: {
      views: day.views + (event === "view" ? 1 : 0),
      downloads: day.downloads + (event === "resume_download" ? 1 : 0),
    },
  };
  const recentKeys = Object.keys(nextDaily).sort().slice(-14);
  const prunedDaily: AnalyticsData["daily"] = {};
  for (const k of recentKeys) prunedDaily[k] = nextDaily[k];

  const updated: AnalyticsData = {
    pageViews: current.pageViews + (event === "view" ? 1 : 0),
    resumeDownloads: current.resumeDownloads + (event === "resume_download" ? 1 : 0),
    projectClicks: current.projectClicks + (event === "project_click" ? 1 : 0),
    contactSubmits: current.contactSubmits + (event === "contact_submit" ? 1 : 0),
    lastUpdatedAt: new Date().toISOString(),
    daily: prunedDaily,
  };
  await writeAnalytics(updated, filePath, db);
  return updated;
}

export async function resetAnalytics(filePath?: string, db?: Client): Promise<AnalyticsData> {
  const fresh = { ...EMPTY_ANALYTICS, lastUpdatedAt: new Date().toISOString(), daily: {} };
  await writeAnalytics(fresh, filePath, db);
  return fresh;
}
