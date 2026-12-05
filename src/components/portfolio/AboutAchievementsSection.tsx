import Image from "next/image";
import { Award, GraduationCap, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PortfolioData } from "@/lib/portfolio-schema";

export function AboutAchievementsSection({ data }: { data: PortfolioData }) {
  const { profile, sections, education, achievements } = data;
  if (!sections.showAbout && !sections.showEducation && !sections.showAchievements) return null;

  return (
    <section id="about" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-12">
        {sections.showAbout && (
          <div className="space-y-5 lg:col-span-5">
            <Card className="overflow-hidden rounded-3xl border-border bg-black p-0 shadow-2xl">
              <Image
                src={profile.aboutPortrait}
                alt={`${profile.name} studio portrait`}
                width={873}
                height={1024}
                className="aspect-[4/5] w-full object-cover object-top"
              />
            </Card>
            {sections.showEducation && education.length > 0 && (
              <div className="space-y-3">
                {education.map((edu) => (
                  <Card key={edu.id} className="border-border bg-card/90 p-5">
                    <div className="flex items-start gap-3">
                      <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <div className="space-y-1">
                        <Badge variant="outline" className="font-mono text-[11px] text-primary">
                          {edu.period}
                        </Badge>
                        <h3 className="font-heading text-base font-semibold">{edu.degree}</h3>
                        <p className="text-sm text-muted-foreground">{edu.institution}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3 text-primary" />
                          {edu.location}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        <div className={`space-y-6 ${sections.showAbout ? "lg:col-span-7" : "lg:col-span-12"}`}>
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-primary">
              Background & Recognition
            </p>
            <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Training, Leadership & Honors
            </h2>
            {!sections.showAbout && sections.showEducation && education.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {education.map((edu) => (
                  <Card key={edu.id} className="border-border bg-card p-4">
                    <p className="font-mono text-xs text-primary">{edu.period}</p>
                    <p className="mt-1 font-heading font-semibold">{edu.degree}</p>
                    <p className="text-sm text-muted-foreground">{edu.institution}</p>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {sections.showAchievements && (
            <div className="grid gap-4 sm:grid-cols-2">
              {achievements.map((item) => (
                <Card key={item.id} className="border-border bg-card/90">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Award className="h-5 w-5 text-primary" />
                      <Badge variant="secondary" className="font-mono text-[11px] text-primary">
                        {item.badge}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2 font-heading text-lg">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
