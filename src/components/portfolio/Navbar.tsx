import Image from "next/image";
import Link from "next/link";
import { FileDown, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PortfolioData } from "@/lib/portfolio-schema";

export function Navbar({ data }: { data: PortfolioData }) {
  const { profile, sections } = data;
  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const links = [
    { show: sections.showProjects, href: "#projects", label: "Projects" },
    { show: sections.showSkills, href: "#skills", label: "Skills" },
    { show: Boolean(profile.github) && (sections.showGitHubStats ?? true), href: "#github", label: "GitHub" },
    { show: sections.showAbout || sections.showAchievements, href: "#about", label: "Experience" },
    { show: sections.showContact, href: "#contact", label: "Contact" },
  ].filter((item) => item.show);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#" className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight">
          {profile.logoUrl ? (
            <Image
              src={profile.logoUrl}
              alt={`${profile.name} logo`}
              width={36}
              height={36}
              className="h-9 w-9 rounded-full border border-primary/50 bg-black object-cover object-top"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-mono text-xs font-semibold text-primary-foreground">
              {initials || "VK"}
            </span>
          )}
          <span>{profile.name}</span>
        </a>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {(data.idCard?.enabled ?? true) && (
            <Button asChild variant="outline" size="sm" title="Digital Contact Card & QR">
              <Link href="/card">
                <QrCode className="mr-1.5 h-3.5 w-3.5 text-primary" />
                <span className="hidden sm:inline">Contact Card</span>
              </Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link href="/resume">
              <FileDown className="mr-1.5 h-3.5 w-3.5" />
              Resume
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
