import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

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

export const EMPTY_ANALYTICS: AnalyticsData = {
  pageViews: 0,
  resumeDownloads: 0,
  projectClicks: 0,
  contactSubmits: 0,
  lastUpdatedAt: "",
  daily: {},
};

export async function readAnalytics(filePath = DEFAULT_ANALYTICS_PATH): Promise<AnalyticsData> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, "utf8");
    const parsed = analyticsSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Return empty defaults before first event
  }
  return { ...EMPTY_ANALYTICS, daily: {} };
}

async function writeAnalytics(data: AnalyticsData, filePath = DEFAULT_ANALYTICS_PATH): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, filePath);
}

export async function trackAnalyticsEvent(
  event: AnalyticsEvent,
  filePath = DEFAULT_ANALYTICS_PATH,
  dateKey = new Date().toISOString().slice(0, 10),
): Promise<AnalyticsData> {
  const current = await readAnalytics(filePath);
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
  await writeAnalytics(updated, filePath);
  return updated;
}

export async function resetAnalytics(filePath = DEFAULT_ANALYTICS_PATH): Promise<AnalyticsData> {
  const fresh = { ...EMPTY_ANALYTICS, lastUpdatedAt: new Date().toISOString(), daily: {} };
  await writeAnalytics(fresh, filePath);
  return fresh;
}
