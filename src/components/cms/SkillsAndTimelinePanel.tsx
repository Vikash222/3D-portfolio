"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PortfolioData } from "@/lib/portfolio-schema";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function SkillsAndTimelinePanel({ data, onChange }: Props) {
  const { skills, education, achievements } = data;

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-semibold">Technical Skill Categories</h3>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...data,
                skills: [...skills, { id: `sk-${Date.now()}`, category: "New Category", items: ["Skill 1"] }],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Skill Group
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {skills.map((group) => (
            <Card key={group.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <Input
                  value={group.category}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      skills: skills.map((s) => (s.id === group.id ? { ...s, category: e.target.value } : s)),
                    })
                  }
                  className="font-heading font-semibold"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => onChange({ ...data, skills: skills.filter((s) => s.id !== group.id) })}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-1">
                <Label>Skills (comma separated)</Label>
                <Textarea
                  rows={2}
                  value={group.items.join(", ")}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      skills: skills.map((s) =>
                        s.id === group.id
                          ? { ...s, items: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) }
                          : s,
                      ),
                    })
                  }
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-semibold">Education</h3>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...data,
                education: [
                  ...education,
                  { id: `edu-${Date.now()}`, institution: "University", degree: "Degree", period: "2024 – 2028", location: "City" },
                ],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Education
          </Button>
        </div>
        <div className="grid gap-4">
          {education.map((edu) => (
            <Card key={edu.id}>
              <CardContent className="grid gap-3 pt-6 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Institution</Label>
                  <Input
                    value={edu.institution}
                    onChange={(e) =>
                      onChange({
                        ...data,
                        education: education.map((x) => (x.id === edu.id ? { ...x, institution: e.target.value } : x)),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Degree</Label>
                  <Input
                    value={edu.degree}
                    onChange={(e) =>
                      onChange({
                        ...data,
                        education: education.map((x) => (x.id === edu.id ? { ...x, degree: e.target.value } : x)),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Period</Label>
                  <Input
                    value={edu.period}
                    onChange={(e) =>
                      onChange({
                        ...data,
                        education: education.map((x) => (x.id === edu.id ? { ...x, period: e.target.value } : x)),
                      })
                    }
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label>Location</Label>
                    <Input
                      value={edu.location}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          education: education.map((x) => (x.id === edu.id ? { ...x, location: e.target.value } : x)),
                        })
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => onChange({ ...data, education: education.filter((x) => x.id !== edu.id) })}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-semibold">Training, Leadership & Achievements</h3>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...data,
                achievements: [
                  ...achievements,
                  { id: `ach-${Date.now()}`, title: "New Achievement", badge: "Honor", description: "Details..." },
                ],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Achievement
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {achievements.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="font-heading text-base">{item.title}</CardTitle>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => onChange({ ...data, achievements: achievements.filter((a) => a.id !== item.id) })}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Title</Label>
                    <Input
                      value={item.title}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          achievements: achievements.map((a) => (a.id === item.id ? { ...a, title: e.target.value } : a)),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Badge</Label>
                    <Input
                      value={item.badge}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          achievements: achievements.map((a) => (a.id === item.id ? { ...a, badge: e.target.value } : a)),
                        })
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Textarea
                    rows={3}
                    value={item.description}
                    onChange={(e) =>
                      onChange({
                        ...data,
                        achievements: achievements.map((a) => (a.id === item.id ? { ...a, description: e.target.value } : a)),
                      })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
