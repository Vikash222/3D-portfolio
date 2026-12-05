import type { PortfolioData } from "@/lib/portfolio-schema";
import { normalizeExternalUrl } from "@/lib/url";
import { AboutAchievementsSection } from "./AboutAchievementsSection";
import { AiTwinAssistant } from "./AiTwinAssistant";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { ContactFooter } from "./ContactFooter";
import { GitHubStatsSection } from "./GitHubStatsSection";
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
        alternateName: ["Vikash", "mrvikash", "Vikash Portfolio", "Vikash Kumar Portfolio", "Portfolio", "vikash", "google", "IIT Madras", "IIT Madras chennai", "AI", "ML", "Deep Learning", "Artificial Intelligence", "ML Engineer", "Machine Learning Engineer", "AI Engineer", "Artificial Intelligence Engineer", "Data Science", "Data Scientist", "Research Intern", "Research Engineer", "Robotics", "Roboticist", "CV", "Computer Vision", "Robotics Engineer", "Robotics Intern", "Robotics Research Intern", "IIT Madras Robotics Intern", "IIT Madras Robotics Intern 2026", "IITM Robotics Intern", "IIT Madras Research Intern", "IITM Research Intern", "IITM Research Intern 2026", "google", "google research", "google intern", "google intern 2026", "google internship 2026", "google internship", "google research intern", "google research intern 2026", "developer", "web developer", "IIT Madras chennai robotics", "IIT Madras chennai robotics intern", "ikgpt", "i.k gujral punjab technical university", "i.k gujral punjab technical university jalandhar", "ikgpt jalandhar", "i.k gujral", "i.k gujral jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university jalandhar", "i.k gujral punjab technical university chennai", "vikash", "engineer", "robotics engineer", "robotics research intern"],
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
        {data.profile.github && (data.sections.showGitHubStats ?? true) && <GitHubStatsSection />}
        <AboutAchievementsSection data={data} />
      </main>
      <ContactFooter data={data} />
      <AiTwinAssistant
        name={data.profile.name}
        avatarUrl={data.profile.logoUrl || data.profile.heroPortrait}
        enabled={data.sections.showAiAssistant}
        waitForWelcome={data.sections.showWelcomeLoader}
      />
    </PortfolioThemeWrapper>
  );
}
