import { Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SkillGroup } from "@/lib/portfolio-schema";

export function SkillsSection({ skills }: { skills: SkillGroup[] }) {
  return (
    <section id="skills" className="border-y border-border bg-card/30">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">Core Stack</p>
        <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Technical Capabilities
        </h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((group) => (
            <Card key={group.id} className="border-border bg-card/90">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 font-heading text-lg">
                  <Cpu className="h-4 w-4 text-primary" />
                  {group.category}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {group.items.map((skill) => (
                  <Badge
                    key={skill}
                    variant="secondary"
                    className="border border-border bg-background/60 px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {skill}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
