import { revalidatePath } from "next/cache";
import { connection, NextResponse } from "next/server";
import { requireCmsAuth } from "@/lib/auth";
import {
  fetchGitHubInsights,
  fetchGitHubPublicRepos,
  syncProjectsWithGithubRepos,
} from "@/lib/github";
import { readPortfolio } from "@/lib/portfolio-store";

export async function GET() {
  await connection();
  const portfolio = await readPortfolio();
  const insights = await fetchGitHubInsights(portfolio.profile.github);
  return NextResponse.json(
    { insights },
    { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } },
  );
}

export async function POST(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const portfolio = await readPortfolio();
  if (!portfolio.profile.github) {
    return NextResponse.json({ error: "GitHub profile URL is not set." }, { status: 400 });
  }
  const live = await fetchGitHubPublicRepos(portfolio.profile.github, { bypassCache: true });
  if (!live) {
    return NextResponse.json({ error: "Could not reach GitHub API right now." }, { status: 502 });
  }
  const synced = syncProjectsWithGithubRepos(portfolio.projects, live.username, live.repos);
  revalidatePath("/");
  revalidatePath("/resume");
  return NextResponse.json({
    ok: true,
    username: live.username,
    repoCount: live.repos.length,
    ...synced,
  });
}
