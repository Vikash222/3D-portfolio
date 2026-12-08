"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp, ExternalLink, FolderGit2, Search, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProjectItem } from "@/lib/portfolio-schema";
import { trackEvent } from "./AnalyticsTracker";

export function ProjectsSection({ projects }: { projects: ProjectItem[] }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  useEffect(() => {
    const onAgentProjects = (ev: Event) => {
      const detail = (ev as CustomEvent<{ category?: string; query?: string; openProjectId?: string }>).detail;
      if (!detail) return;
      if (detail.category !== undefined) {
        setCategory(detail.category || "All");
        if (!detail.category || detail.category === "All") setShowAll(true);
      }
      if (detail.query !== undefined) setQuery(detail.query);
      if (detail.openProjectId) {
        const hit = projects.find((p) => p.id === detail.openProjectId);
        if (hit) setSelected(hit);
      }
    };
    window.addEventListener("portfolio:agent-projects", onAgentProjects);
    return () => window.removeEventListener("portfolio:agent-projects", onAgentProjects);
  }, [projects]);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(projects.map((p) => p.category)))],
    [projects],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesCat = category === "All" || p.category === category;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [projects, category, query]);

  const isFiltering = category !== "All" || query.trim().length > 0;
  const visibleProjects = showAll || isFiltering ? filtered : filtered.slice(0, 3);
  const hasMore = !isFiltering && filtered.length > 3;

  return (
    <section id="projects" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Selected Engineering</p>
          <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Key Projects & Repositories
          </h2>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title or stack..."
            className="pl-9"
          />
        </div>
      </div>

      <Tabs value={category} onValueChange={setCategory} className="mt-6">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1 bg-card p-1">
          {categories.map((cat) => (
            <TabsTrigger key={cat} value={cat} className="text-xs sm:text-sm">
              {cat}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleProjects.map((project) => (
          <Card
            key={project.id}
            className="group flex flex-col justify-between border-border bg-card/90 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50"
          >
            <div>
              {project.imageUrl && (
                <div className="aspect-video overflow-hidden rounded-t-xl border-b border-border bg-secondary">
                  <Image
                    src={project.imageUrl}
                    alt={project.title}
                    width={800}
                    height={450}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="font-mono text-[11px] text-primary">
                    {project.category}
                  </Badge>
                  {project.featured && (
                    <Badge variant="outline" className="gap-1 border-primary/40 text-[11px] text-primary">
                      <Star className="h-3 w-3 fill-primary" />
                      Featured
                    </Badge>
                  )}
                </div>
                <CardTitle className="mt-2 font-heading text-xl">{project.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {project.summary}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {project.techStack.map((tech) => (
                    <Badge key={tech} variant="outline" className="border-border bg-background/50 font-mono text-[11px]">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </div>
            <CardFooter className="flex flex-wrap gap-2 pt-2">
              {project.repoUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={project.repoUrl} target="_blank" rel="noreferrer" onClick={() => trackEvent("project_click")}>
                    <FolderGit2 className="mr-1.5 h-3.5 w-3.5" />
                    Code
                  </a>
                </Button>
              )}
              {project.liveUrl && (
                <Button asChild size="sm">
                  <a href={project.liveUrl} target="_blank" rel="noreferrer" onClick={() => trackEvent("project_click")}>
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    Live
                  </a>
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto"
                onClick={() => {
                  trackEvent("project_click");
                  setSelected(project);
                }}
              >
                Details
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setShowAll((prev) => !prev)}
            className="gap-2 font-medium"
          >
            {showAll ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Show Less (Top 3)
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Show All {filtered.length} Projects
              </>
            )}
          </Button>
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className="border-border bg-card text-card-foreground sm:max-w-lg">
            <DialogHeader>
              <Badge variant="secondary" className="w-fit font-mono text-xs text-primary">
                {selected.category}
              </Badge>
              <DialogTitle className="font-heading text-2xl">{selected.title}</DialogTitle>
              <DialogDescription className="pt-2 text-sm leading-relaxed text-muted-foreground">
                {selected.summary}
              </DialogDescription>
            </DialogHeader>
            {selected.imageUrl && (
              <Image
                src={selected.imageUrl}
                alt={selected.title}
                width={800}
                height={450}
                className="max-h-56 w-full rounded-lg border border-border object-cover"
              />
            )}
            <div className="flex flex-wrap gap-1.5">
              {selected.techStack.map((t) => (
                <Badge key={t} variant="outline" className="font-mono text-xs">
                  {t}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {selected.repoUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={selected.repoUrl} target="_blank" rel="noreferrer">
                    <FolderGit2 className="mr-1.5 h-4 w-4" />
                    Repository
                  </a>
                </Button>
              )}
              {selected.liveUrl && (
                <Button asChild size="sm">
                  <a href={selected.liveUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="mr-1.5 h-4 w-4" />
                    Visit Live Site
                  </a>
                </Button>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
