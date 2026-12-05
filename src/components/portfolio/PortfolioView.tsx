import type { PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { AboutAchievementsSection } from "./AboutAchievementsSection";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { ContactFooter } from "./ContactFooter";
import { HeroSection } from "./HeroSection";
import { Navbar } from "./Navbar";
import { PortfolioThemeWrapper } from "./PortfolioThemeWrapper";
import { ProjectsSection } from "./ProjectsSection";
import { SkillsSection } from "./SkillsSection";
import { WelcomeLoader } from "./WelcomeLoader";

export function PortfolioView({ data }: { data: PortfolioData }) {
  const baseUrl = normalizeExternalUrl(data.profile.website) || "https://mrvikash.in";
  const sameAs = [data.profile.github, data.profile.linkedin, data.profile.website]
    .map(normalizeExternalUrl)
    .filter(Boolean);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: data.profile.name,
        alternateName: ["Vikash", "mrvikash", "Vikash Portfolio", "Vikash Kumar Portfolio"],
        url: baseUrl,
        image: data.profile.heroPortrait.startsWith("http")
          ? data.profile.heroPortrait
          : `${baseUrl}${data.profile.heroPortrait}`,
        email: `mailto:${data.profile.email}`,
        jobTitle: data.profile.roleLine,
        description: data.profile.careerObjective,
        address: {
          "@type": "PostalAddress",
          addressLocality: data.profile.location,
          addressCountry: "IN",
        },
        alumniOf: data.education.map((e) => ({
          "@type": "CollegeOrUniversity",
          name: e.institution,
        })),
        knowsAbout: data.skills.flatMap((g) => g.items),
        sameAs,
      },
      {
        "@type": "WebSite",
        name: `${data.profile.name} Portfolio`,
        url: baseUrl,
      },
    ],
  };

  return (
    <PortfolioThemeWrapper theme={data.theme}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <AnalyticsTracker />
      <WelcomeLoader enabled={data.sections.showWelcomeLoader} />
      <Navbar data={data} />
      <main>
        <HeroSection data={data} />
        {data.sections.showProjects && <ProjectsSection projects={data.projects} />}
        {data.sections.showSkills && <SkillsSection skills={data.skills} />}
        <AboutAchievementsSection data={data} />
      </main>
      <ContactFooter data={data} />
    </PortfolioThemeWrapper>
  );
}
