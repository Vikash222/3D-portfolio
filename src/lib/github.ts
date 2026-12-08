import type { ProjectItem } from "./portfolio-schema";
import { normalizeExternalUrl } from "./url";

export interface GitHubContributionDay {
  date: string;
  level: number;
}

export interface GitHubLanguageShare {
  name: string;
  pct: number;
}

export interface GitHubTopRepo {
  name: string;
  description: string;
  stars: number;
  language: string;
  url: string;
}

export interface GitHubRepoRecord {
  name: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  topics?: string[];
  homepage: string | null;
  html_url: string;
  fork: boolean;
  archived?: boolean;
  pushed_at?: string;
}

export interface GitHubInsights {
  username: string;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  totalStars: number;
  totalContributions: number;
  languages: GitHubLanguageShare[];
  topRepos: GitHubTopRepo[];
  weeks: GitHubContributionDay[][];
  fetchedAt: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const REPO_CACHE_TTL_MS = 60 * 1000;
const cache = new Map<string, { expiresAt: number; data: GitHubInsights }>();
const repoCache = new Map<string, { expiresAt: number; repos: GitHubRepoRecord[] }>();

export function extractGithubUsername(githubUrl: string): string | null {
  const trimmed = githubUrl.trim();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0]
    ?.trim();
  if (!cleaned || !/^[a-zA-Z0-9-]{1,39}$/.test(cleaned)) return null;
  return cleaned;
}

async function fetchWithTimeout(
  url: string,
  accept: string,
  authHeader?: string,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    return await fetch(url, {
      cache: "no-store",
      headers: {
        "User-Agent": "vikash-portfolio-app",
        Accept: accept,
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function parseContributionWeeks(html: string): { total: number; weeks: GitHubContributionDay[][] } {
  const countMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const total = countMatch ? Number(countMatch[1].replaceAll(",", "")) || 0 : 0;

  const days: GitHubContributionDay[] = [];
  for (const m of html.matchAll(/<td[^>]*data-date="([^"]+)"[^>]*data-level="(\d)"[^>]*>/g)) {
    days.push({ date: m[1], level: Number(m[2]) || 0 });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  const weeks: GitHubContributionDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return { total, weeks };
}

export async function fetchGitHubInsights(githubUrl: string): Promise<GitHubInsights | null> {
  const username = extractGithubUsername(githubUrl);
  if (!username) return null;

  const cached = cache.get(username);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  const authHeader = token ? `Bearer ${token}` : undefined;

  const [userRes, reposRes, contribRes] = await Promise.allSettled([
    fetchWithTimeout(`https://api.github.com/users/${username}`, "application/vnd.github+json", authHeader),
    fetchWithTimeout(
      `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
      "application/vnd.github+json",
      authHeader,
    ),
    fetchWithTimeout(`https://github.com/users/${username}/contributions`, "text/html"),
  ]);

  if (userRes.status !== "fulfilled" || !userRes.value.ok) {
    return cached?.data ?? null;
  }

  const user = (await userRes.value.json()) as {
    html_url?: string;
    public_repos?: number;
    followers?: number;
  };

  let repos: Array<{
    name: string;
    description: string | null;
    stargazers_count: number;
    language: string | null;
    html_url: string;
    fork: boolean;
  }> = [];

  if (reposRes.status === "fulfilled" && reposRes.value.ok) {
    repos = (await reposRes.value.json()) as typeof repos;
  }

  const ownRepos = repos.filter((r) => !r.fork);
  const repoPool = ownRepos.length > 0 ? ownRepos : repos;
  const totalStars = repoPool.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  const langCounts = new Map<string, number>();
  for (const r of repoPool) {
    if (r.language) langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
  }
  const totalLangRepos = Array.from(langCounts.values()).reduce((a, b) => a + b, 0) || 1;
  const languages = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, pct: Math.round((count / totalLangRepos) * 100) }));

  const topRepos = [...repoPool]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 3)
    .map((r) => ({
      name: r.name,
      description: r.description || "Production repository",
      stars: r.stargazers_count || 0,
      language: r.language || "Code",
      url: r.html_url,
    }));

  let totalContributions = 0;
  let weeks: GitHubContributionDay[][] = [];
  if (contribRes.status === "fulfilled" && contribRes.value.ok) {
    const parsed = parseContributionWeeks(await contribRes.value.text());
    totalContributions = parsed.total;
    weeks = parsed.weeks;
  }

  const insights: GitHubInsights = {
    username,
    profileUrl: user.html_url || `https://github.com/${username}`,
    publicRepos: user.public_repos ?? repoPool.length,
    followers: user.followers ?? 0,
    totalStars,
    totalContributions,
    languages,
    topRepos,
    weeks,
    fetchedAt: new Date().toISOString(),
  };

  cache.set(username, { expiresAt: Date.now() + CACHE_TTL_MS, data: insights });
  return insights;
}

export function extractGithubRepoKey(
  repoUrl: string,
): { owner: string; repo: string } | null {
  const match = repoUrl.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/?#]+)/i);
  if (!match) return null;
  const owner = match[1].trim().toLowerCase();
  const repo = match[2].replace(/\.git$/i, "").trim().toLowerCase();
  return owner && repo ? { owner, repo } : null;
}

export async function fetchGitHubPublicRepos(
  githubUrl: string,
  options?: { bypassCache?: boolean },
): Promise<{ username: string; repos: GitHubRepoRecord[] } | null> {
  const username = extractGithubUsername(githubUrl);
  if (!username) return null;

  const cached = repoCache.get(username);
  if (!options?.bypassCache && cached && cached.expiresAt > Date.now()) {
    return { username, repos: cached.repos };
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  const authHeader = token ? `Bearer ${token}` : undefined;
  try {
    const res = await fetchWithTimeout(
      `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
      "application/vnd.github+json",
      authHeader,
    );
    if (!res.ok) {
      return cached ? { username, repos: cached.repos } : null;
    }
    const raw = (await res.json()) as GitHubRepoRecord[];
    if (!Array.isArray(raw)) {
      return cached ? { username, repos: cached.repos } : null;
    }
    const repos = raw.filter(
      (r) => !r.fork && !r.archived && r.name.toLowerCase() !== username.toLowerCase(),
    );
    repoCache.set(username, { expiresAt: Date.now() + REPO_CACHE_TTL_MS, repos });
    return { username, repos };
  } catch {
    return cached ? { username, repos: cached.repos } : null;
  }
}

const UPPER_TOKENS = new Set(["ai", "ml", "cv", "ivr", "api", "ui", "ux", "ptu", "3d", "dsa"]);

function formatRepoTitle(name: string): string {
  const spaced = name
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  if (!spaced) return name;
  return spaced
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (UPPER_TOKENS.has(lower)) return word.toUpperCase();
      if (/[a-z].*[A-Z]/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function inferRepoCategory(r: GitHubRepoRecord): string {
  const text = `${r.language ?? ""} ${(r.topics ?? []).join(" ")} ${r.name} ${r.description ?? ""}`.toLowerCase();
  if (/\b(ai|ml|cv|survil|ivr|llm|neural|vision|openai|gemini|resume-forge)\b/.test(text)) {
    return "AI / ML";
  }
  if (/\b(dart|flutter|android|kotlin|swift|ios|kavach)\b/.test(text)) {
    return "Mobile & Full-Stack";
  }
  if (/\b(typescript|javascript|php|html|css|nextjs|react|node)\b/.test(text) || r.homepage) {
    return "Full-Stack";
  }
  return r.language || "Open Source";
}

function repoToProjectItem(r: GitHubRepoRecord): ProjectItem {
  const liveUrl = normalizeExternalUrl(r.homepage || "");
  const stack = Array.from(
    new Set([r.language, ...(r.topics ?? []).slice(0, 4)].filter((x): x is string => Boolean(x?.trim()))),
  );
  return {
    id: `gh-${r.name.toLowerCase()}`,
    title: formatRepoTitle(r.name),
    category: inferRepoCategory(r),
    summary:
      r.description?.trim() ||
      (liveUrl
        ? `Live web project deployed from public GitHub repository (${r.language || "Code"}).`
        : `Public ${r.language || "software"} repository synced automatically from GitHub.`),
    techStack: stack.length > 0 ? stack : ["GitHub"],
    repoUrl: r.html_url,
    liveUrl,
    imageUrl: "",
    featured: r.stargazers_count > 0,
  };
}

export function syncProjectsWithGithubRepos(
  cmsProjects: ProjectItem[],
  username: string,
  repos: GitHubRepoRecord[],
): { projects: ProjectItem[]; added: number; removed: number } {
  const ownerLower = username.toLowerCase();
  const liveBySlug = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const matched = new Set<string>();
  const merged: ProjectItem[] = [];
  let removed = 0;

  for (const item of cmsProjects) {
    const ghKey = extractGithubRepoKey(item.repoUrl);
    if (ghKey && ghKey.owner === ownerLower) {
      const liveRepo = liveBySlug.get(ghKey.repo);
      if (!liveRepo) {
        removed += 1;
        continue;
      }
      matched.add(ghKey.repo);
      merged.push({
        ...item,
        repoUrl: liveRepo.html_url,
        liveUrl: item.liveUrl || normalizeExternalUrl(liveRepo.homepage || ""),
      });
    } else {
      merged.push(item);
    }
  }

  const additions = repos
    .filter((r) => !matched.has(r.name.toLowerCase()))
    .sort((a, b) => {
      const aScore = (a.homepage ? 2 : 0) + (a.stargazers_count > 0 ? 1 : 0);
      const bScore = (b.homepage ? 2 : 0) + (b.stargazers_count > 0 ? 1 : 0);
      if (bScore !== aScore) return bScore - aScore;
      return (b.pushed_at ?? "").localeCompare(a.pushed_at ?? "");
    })
    .map(repoToProjectItem);

  return {
    projects: [...merged, ...additions],
    added: additions.length,
    removed,
  };
}
