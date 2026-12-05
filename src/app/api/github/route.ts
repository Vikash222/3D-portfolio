import { connection, NextResponse } from "next/server";
import { fetchGitHubInsights } from "@/lib/github";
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
