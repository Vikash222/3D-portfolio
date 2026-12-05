"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { PortfolioData, ProjectItem } from "@/lib/portfolio-schema";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function ProjectsPanel({ data, onChange }: Props) {
  const { projects, media } = data;
  const images = media.filter((m) => m.kind !== "document");

  const updateProject = (id: string, patch: Partial<ProjectItem>) =>
    onChange({
      ...data,
      projects: projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });

  const moveProject = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange({ ...data, projects: copy });
  };

  const addProject = () =>
    onChange({
      ...data,
      projects: [
        {
          id: `proj-${Date.now()}`,
          title: "New Project",
          category: "Full-Stack",
          summary: "Describe the problem solved, architecture, and impact.",
          techStack: ["Next.js", "TypeScript"],
          repoUrl: "",
          liveUrl: "",
          imageUrl: "",
          featured: false,
        },
        ...projects,
      ],
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {projects.length} projects published. Reorder, edit tech stacks, attach preview images, or toggle Featured.
        </p>
        <Button type="button" onClick={addProject}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Project
        </Button>
      </div>

      <div className="grid gap-4">
        {projects.map((project, idx) => (
          <Card key={project.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
              <div className="flex items-center gap-2">
                <CardTitle className="font-heading text-base">{project.title}</CardTitle>
                {project.featured && <Badge>Featured</Badge>}
              </div>
              <div className="flex items-center gap-1">
                <Button type="button" size="icon" variant="ghost" onClick={() => moveProject(idx, -1)} disabled={idx === 0}>
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button type="button" size="icon" variant="ghost" onClick={() => moveProject(idx, 1)} disabled={idx === projects.length - 1}>
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => onChange({ ...data, projects: projects.filter((p) => p.id !== project.id) })}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Title</Label>
                    <Input value={project.title} onChange={(e) => updateProject(project.id, { title: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Category</Label>
                    <Input value={project.category} onChange={(e) => updateProject(project.id, { category: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Summary</Label>
                  <Textarea rows={3} value={project.summary} onChange={(e) => updateProject(project.id, { summary: e.target.value })} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor={`feat-${project.id}`}>Featured Project</Label>
                  <Switch
                    id={`feat-${project.id}`}
                    checked={project.featured}
                    onCheckedChange={(v) => updateProject(project.id, { featured: v })}
                  />
                </div>
              </div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Tech Stack (comma separated)</Label>
                  <Input
                    value={project.techStack.join(", ")}
                    onChange={(e) =>
                      updateProject(project.id, {
                        techStack: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                      })
                    }
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>GitHub / Repo URL</Label>
                    <Input value={project.repoUrl} onChange={(e) => updateProject(project.id, { repoUrl: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Live Demo URL</Label>
                    <Input value={project.liveUrl} onChange={(e) => updateProject(project.id, { liveUrl: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Preview Image URL (or pick from Media)</Label>
                  <div className="flex gap-2">
                    <Input
                      value={project.imageUrl}
                      onChange={(e) => updateProject(project.id, { imageUrl: e.target.value })}
                      placeholder="/uploads/... or https://..."
                    />
                    <Select
                      value={project.imageUrl || "__none__"}
                      onValueChange={(v) => updateProject(project.id, { imageUrl: v === "__none__" ? "" : v })}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Media" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">No Image</SelectItem>
                        {images.map((img) => (
                          <SelectItem key={img.id} value={img.url}>
                            {img.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
