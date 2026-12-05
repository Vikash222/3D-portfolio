"use client";

import Link from "next/link";
import { ArrowLeft, FileDown, Printer, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { trackEvent } from "./AnalyticsTracker";

export function PrintableResume({ data }: { data: PortfolioData }) {
  const { profile, skills, projects, education, achievements } = data;

  const handlePrint = () => {
    trackEvent("resume_download");
    window.print();
  };

  return (
    <div className="min-h-screen bg-neutral-100 py-8 text-neutral-900 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Button asChild variant="outline" size="sm" className="bg-white">
          <Link href="/">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Portfolio
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          {profile.resumeUrl && (
            <Button asChild variant="outline" size="sm" className="bg-white">
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent("resume_download")}
              >
                <FileDown className="mr-1.5 h-4 w-4" />
                Uploaded PDF
              </a>
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="bg-white">
            <Link href="/admin">
              <SlidersHorizontal className="mr-1.5 h-4 w-4" />
              Edit in CMS
            </Link>
          </Button>
          <Button type="button" size="sm" onClick={handlePrint}>
            <Printer className="mr-1.5 h-4 w-4" />
            Print / Save Synced PDF
          </Button>
        </div>
      </div>

      <article className="mx-auto max-w-4xl bg-white p-8 shadow-lg sm:p-12 print:max-w-none print:p-6 print:shadow-none">
        <header className="border-b-2 border-neutral-900 pb-4 text-center">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight uppercase text-neutral-950">
            {profile.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-neutral-700">{profile.roleLine}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-neutral-600">
            <span>{profile.location}</span>
            <span>·</span>
            <a href={`mailto:${profile.email}`} className="underline">
              {profile.email}
            </a>
            {profile.website && (
              <>
                <span>·</span>
                <a href={normalizeExternalUrl(profile.website)} className="underline">
                  {profile.website.replace(/^https?:\/\//, "")}
                </a>
              </>
            )}
            {profile.github && (
              <>
                <span>·</span>
                <a href={normalizeExternalUrl(profile.github)} className="underline">
                  {profile.github.replace(/^https?:\/\//, "")}
                </a>
              </>
            )}
            {profile.linkedin && (
              <>
                <span>·</span>
                <a href={normalizeExternalUrl(profile.linkedin)} className="underline">
                  LinkedIn
                </a>
              </>
            )}
          </div>
        </header>

        <section className="mt-5">
          <h2 className="border-b border-neutral-300 pb-1 text-xs font-bold tracking-widest uppercase text-neutral-900">
            Career Objective
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-neutral-800">{profile.careerObjective}</p>
        </section>

        <section className="mt-5">
          <h2 className="border-b border-neutral-300 pb-1 text-xs font-bold tracking-widest uppercase text-neutral-900">
            Technical Skills
          </h2>
          <div className="mt-2 space-y-1 text-xs text-neutral-800">
            {skills.map((group) => (
              <p key={group.id}>
                <span className="font-semibold text-neutral-950">{group.category}:</span>{" "}
                {group.items.join(", ")}
              </p>
            ))}
          </div>
        </section>

        <section className="mt-5">
          <h2 className="border-b border-neutral-300 pb-1 text-xs font-bold tracking-widest uppercase text-neutral-900">
            Key Projects &amp; GitHub Repositories
          </h2>
          <ul className="mt-2 space-y-2 text-xs text-neutral-800">
            {projects.map((p) => {
              const link = p.liveUrl || p.repoUrl;
              return (
                <li key={p.id} className="leading-snug">
                  <span className="font-bold text-neutral-950">{p.title}</span>{" "}
                  <span className="text-neutral-600">({p.techStack.join(", ")})</span> — {p.summary}
                  {link && (
                    <span className="ml-1 text-neutral-600">
                      [{link.replace(/^https?:\/\//, "")}]
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-5">
          <h2 className="border-b border-neutral-300 pb-1 text-xs font-bold tracking-widest uppercase text-neutral-900">
            Education
          </h2>
          <div className="mt-2 space-y-2 text-xs text-neutral-800">
            {education.map((edu) => (
              <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-bold text-neutral-950">{edu.institution}</p>
                  <p className="italic">{edu.degree}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{edu.period}</p>
                  <p className="text-neutral-600">{edu.location}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5">
          <h2 className="border-b border-neutral-300 pb-1 text-xs font-bold tracking-widest uppercase text-neutral-900">
            Training, Leadership &amp; Achievements
          </h2>
          <ul className="mt-2 space-y-1.5 text-xs text-neutral-800">
            {achievements.map((a) => (
              <li key={a.id} className="leading-snug">
                <span className="font-bold text-neutral-950">{a.title}:</span> {a.description}
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
