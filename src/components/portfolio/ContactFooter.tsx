import Image from "next/image";
import Link from "next/link";
import { Briefcase, FileDown, FolderGit2, Globe, QrCode, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { ResumePdfButton } from "./AnalyticsTracker";
import { ContactForm } from "./ContactForm";
import { ReferralsDialogButton } from "./ReferralsDialogButton";

export function ContactFooter({ data }: { data: PortfolioData }) {
  const { profile, theme, sections } = data;

  return (
    <footer className="border-t border-border bg-card/40">
      {sections.showContact && (
        <section id="contact" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <Card className="overflow-hidden rounded-3xl border-border bg-card p-6 sm:p-10">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-primary">
                    Let&apos;s Collaborate
                  </p>
                  <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                    Ready to build scalable web, mobile, and AI products.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    Reach out directly for Software Development, Full-Stack, or AI/ML roles.
                  </p>
                </div>
                <ContactForm email={profile.email} recipientName={profile.name} />
                <div className="flex flex-wrap items-center gap-4 pt-2 text-sm text-muted-foreground">
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/resume">
                      <FileDown className="mr-1.5 h-3.5 w-3.5" />
                      Synced Resume
                    </Link>
                  </Button>
                  {(data.idCard?.enabled ?? true) && (
                    <Button asChild variant="outline" size="sm">
                      <Link href="/card">
                        <QrCode className="mr-1.5 h-3.5 w-3.5 text-primary" />
                        Contact Card
                      </Link>
                    </Button>
                  )}
                  {profile.resumeUrl && <ResumePdfButton href={profile.resumeUrl} />}
                  {profile.github && (
                    <a href={normalizeExternalUrl(profile.github)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">
                      <FolderGit2 className="h-4 w-4" />
                      GitHub
                    </a>
                  )}
                  {profile.website && (
                    <a href={normalizeExternalUrl(profile.website)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">
                      <Globe className="h-4 w-4" />
                      {profile.website.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                  {profile.linkedin && (
                    <a href={normalizeExternalUrl(profile.linkedin)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">
                      <Briefcase className="h-4 w-4" />
                      LinkedIn
                    </a>
                  )}
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-border bg-black">
                  <Image
                    src={profile.contactPortrait}
                    alt={`${profile.name} close-up`}
                    width={768}
                    height={1024}
                    className="aspect-[3/4] w-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </Card>
        </section>
      )}
      <Separator />
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <p>{theme.footerText || `© ${new Date().getFullYear()} ${profile.name}`}</p>
          <span>·</span>
          <ReferralsDialogButton referrals={data.referrals} />
        </div>
        <Link href="/admin" className="inline-flex items-center gap-1.5 hover:text-primary">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Manage Portfolio in CMS
        </Link>
      </div>
    </footer>
  );
}
