"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Flame, FolderGit2, GitBranch, Star, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GitHubInsights } from "@/lib/github";

const LEVEL_OPACITY = [0.07, 0.28, 0.5, 0.75, 1];

export function GitHubStatsSection() {
  const [data, setData] = useState<GitHubInsights | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/github")
      .then((r) => r.json())
      .then((body: { insights?: GitHubInsights | null }) => {
        if (active) setData(body.insights ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loaded && !data) return null;

  return (
    <section id="github" className="border-t border-border bg-card/20 py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-primary">Open Source Telemetry</p>
            <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Live GitHub Activity
            </h2>
          </div>
          {data && (
            <Button asChild variant="outline" size="sm">
              <a href={data.profileUrl} target="_blank" rel="noreferrer">
                <FolderGit2 className="mr-1.5 h-3.5 w-3.5 text-primary" />
                @{data.username}
                <ExternalLink className="ml-1.5 h-3 w-3" />
              </a>
            </Button>
          )}
        </div>

        {!loaded ? (
          <Card className="mt-8 h-64 animate-pulse border-border bg-card/60" />
        ) : (
          data && (
            <div className="mt-8 space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Card className="border-border bg-card/85 p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Contributions (1Y)</span>
                    <Flame className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-bold text-primary">
                    {data.totalContributions > 0 ? data.totalContributions.toLocaleString() : "Active"}
                  </p>
                </Card>
                <Card className="border-border bg-card/85 p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Public Repos</span>
                    <GitBranch className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-bold">{data.publicRepos}</p>
                </Card>
                <Card className="border-border bg-card/85 p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Total Stars</span>
                    <Star className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-bold">{data.totalStars}</p>
                </Card>
                <Card className="border-border bg-card/85 p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Followers</span>
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-bold">{data.followers}</p>
                </Card>
              </div>

              {data.weeks.length > 0 && (
                <Card className="border-border bg-card/85">
                  <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
                    <CardTitle className="font-heading text-base">Contribution Graph</CardTitle>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span>Less</span>
                      {LEVEL_OPACITY.map((op, idx) => (
                        <span
                          key={idx}
                          className="h-2.5 w-2.5 rounded-[2px]"
                          style={{ backgroundColor: "var(--primary)", opacity: op }}
                        />
                      ))}
                      <span>More</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto pb-1">
                      <div className="inline-grid grid-flow-col gap-1">
                        {data.weeks.map((week, wIdx) => (
                          <div key={wIdx} className="grid grid-rows-7 gap-1">
                            {week.map((day) => (
                              <span
                                key={day.date}
                                title={`${day.date} (level ${day.level})`}
                                className="h-2.5 w-2.5 rounded-[2px] transition-transform hover:scale-125"
                                style={{
                                  backgroundColor: "var(--primary)",
                                  opacity: LEVEL_OPACITY[Math.min(4, Math.max(0, day.level))],
                                }}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid gap-4 lg:grid-cols-12">
                {data.languages.length > 0 && (
                  <Card className="border-border bg-card/85 lg:col-span-5">
                    <CardHeader className="pb-3">
                      <CardTitle className="font-heading text-base">Primary Languages</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {data.languages.map((lang) => (
                        <div key={lang.name} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium">{lang.name}</span>
                            <span className="font-mono text-muted-foreground">{lang.pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${Math.max(8, lang.pct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {data.topRepos.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
                    {data.topRepos.map((repo) => (
                      <Card key={repo.name} className="flex flex-col justify-between border-border bg-card/85 p-4">
                        <div className="space-y-1.5">
                          <a
                            href={repo.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-heading text-sm font-semibold hover:text-primary"
                          >
                            <span className="truncate">{repo.name}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                            {repo.description}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-between pt-2">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {repo.language}
                          </Badge>
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">
                            <Star className="h-3 w-3 fill-primary" />
                            {repo.stars}
                          </span>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
}
