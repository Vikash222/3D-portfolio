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
const cache = new Map<string, { expiresAt: number; data: GitHubInsights }>();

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
