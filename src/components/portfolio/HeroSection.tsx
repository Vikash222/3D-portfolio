import Image from "next/image";
import { ArrowUpRight, Briefcase, FolderGit2, MapPin, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { EmailDialogButton } from "./ContactForm";
import { HeroTiltCard } from "./HeroTiltCard";
import { ParticleMeshCanvas } from "./ParticleMeshCanvas";

export function HeroSection({ data }: { data: PortfolioData }) {
  const { profile, theme, sections, metrics } = data;
  const roles = profile.roleLine.split("|").map((r) => r.trim()).filter(Boolean);

  return (
    <section className="relative overflow-hidden border-b border-border bg-architectural-grid">
      <ParticleMeshCanvas />
      <div
        className="pointer-events-none absolute -top-24 right-0 h-[520px] w-[520px] rounded-full blur-3xl opacity-20"
        style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }}
      />
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2.5">
            {profile.isAvailable && (
              <Badge variant="outline" className="border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-foreground">
                <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                {profile.availabilityText}
              </Badge>
            )}
            <Badge variant="secondary" className="gap-1 px-2.5 py-1 font-mono text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 text-primary" />
              {profile.location}
            </Badge>
          </div>
          <div className="space-y-3">
            <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              {profile.name}
            </h1>
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <Badge key={role} variant="outline" className="border-border bg-card/60 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {role}
                </Badge>
              ))}
            </div>
          </div>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {profile.careerObjective}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="font-semibold">
              <a href="#projects">
                Explore Flagship Work
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
            <EmailDialogButton email={profile.email} recipientName={profile.name} />
            {profile.github && (
              <Button asChild variant="ghost" size="lg">
                <a href={normalizeExternalUrl(profile.github)} target="_blank" rel="noreferrer">
                  <FolderGit2 className="mr-2 h-4 w-4" />
                  GitHub
                </a>
              </Button>
            )}
            {profile.linkedin && (
              <Button asChild variant="ghost" size="lg">
                <a href={normalizeExternalUrl(profile.linkedin)} target="_blank" rel="noreferrer">
                  <Briefcase className="mr-2 h-4 w-4 text-primary" />
                  LinkedIn
                </a>
              </Button>
            )}
          </div>
          {sections.showMetrics && metrics.length > 0 && (
            <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
              {metrics.map((m) => (
                <Card key={m.id} className="border-border bg-card/80 p-3.5 backdrop-blur">
                  <p className="font-heading text-2xl font-bold text-primary">{m.value}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{m.label}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
        <HeroTiltCard className="lg:col-span-5">
          <Card className="relative overflow-hidden rounded-3xl border-border bg-gradient-to-b from-card via-card to-background p-4 pb-0 shadow-2xl">
            <div
              className="pointer-events-none absolute inset-x-8 top-6 h-72 rounded-full blur-3xl opacity-25"
              style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }}
            />
            <div className="relative flex justify-center pt-2" style={{ transform: "translateZ(20px)" }}>
              <Image
                src={profile.heroPortrait}
                alt={`${profile.name} portrait`}
                width={853}
                height={1024}
                priority
                className="mask-portrait-fade relative z-10 h-[380px] w-auto object-contain sm:h-[440px]"
              />
            </div>
            {theme.heroBadge && (
              <div className="relative z-20 -mt-8 mb-4 flex items-center justify-center" style={{ transform: "translateZ(34px)" }}>
                <Badge className="gap-1.5 border border-border bg-background/90 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {theme.heroBadge}
                </Badge>
              </div>
            )}
          </Card>
        </HeroTiltCard>
      </div>
    </section>
  );
}
