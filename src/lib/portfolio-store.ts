import fs from "node:fs/promises";
import path from "node:path";
import type { Client } from "@libsql/client/http";
import { DEFAULT_PORTFOLIO } from "./default-portfolio";
import { fetchGitHubPublicRepos, syncProjectsWithGithubRepos } from "./github";
import { portfolioSchema, type PortfolioData } from "./portfolio-schema";
import { getKvJson, getTursoClient, isTursoEnabled, setKvJson } from "./turso";

const DEFAULT_DATA_PATH = path.join(process.cwd(), "data", "portfolio.json");
const KV_KEY = "portfolio";

async function readLocalSeed(): Promise<PortfolioData> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ DEFAULT_DATA_PATH, "utf8");
    const parsed = portfolioSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Fall back to static defaults
  }
  return DEFAULT_PORTFOLIO;
}

export async function readPortfolio(
  filePath?: string,
  db?: Client,
): Promise<PortfolioData> {
  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    const raw = await getKvJson<unknown>(KV_KEY, client);
    if (raw) {
      const parsed = portfolioSchema.safeParse(raw);
      if (parsed.success) return parsed.data;
    }
    const seed = await readLocalSeed();
    await savePortfolio(seed, undefined, client);
    return seed;
  }

  const target = filePath ?? DEFAULT_DATA_PATH;
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ target, "utf8");
    const parsed = portfolioSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Seed defaults on first read or invalid file
  }
  await savePortfolio(DEFAULT_PORTFOLIO, target);
  return DEFAULT_PORTFOLIO;
}

export async function savePortfolio(
  input: PortfolioData,
  filePath?: string,
  db?: Client,
): Promise<PortfolioData> {
  const validated = portfolioSchema.parse({
    ...input,
    updatedAt: new Date().toISOString(),
  });

  if (db || (!filePath && isTursoEnabled())) {
    const client = db ?? getTursoClient();
    await setKvJson(KV_KEY, validated, client);
    return validated;
  }

  const target = filePath ?? DEFAULT_DATA_PATH;
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tempPath = `${target}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(validated, null, 2), "utf8");
  await fs.rename(tempPath, target);
  return validated;
}

export async function resetPortfolio(
  filePath?: string,
  db?: Client,
): Promise<PortfolioData> {
  return savePortfolio(DEFAULT_PORTFOLIO, filePath, db);
}

export async function readLivePortfolio(
  options?: { bypassGithubCache?: boolean },
): Promise<PortfolioData> {
  const data = await readPortfolio();
  if (!data.sections.syncGithubProjects || !data.profile.github) {
    return data;
  }
  const live = await fetchGitHubPublicRepos(data.profile.github, {
    bypassCache: options?.bypassGithubCache,
  });
  if (!live) return data;
  const { projects } = syncProjectsWithGithubRepos(data.projects, live.username, live.repos);
  return { ...data, projects };
}
