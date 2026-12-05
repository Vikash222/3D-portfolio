import type { PortfolioData } from "@/lib/portfolio-schema";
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
  return (
    <PortfolioThemeWrapper theme={data.theme}>
      <AnalyticsTracker />
      <WelcomeLoader
        brandName={data.profile.name}
        enabled={data.sections.showWelcomeLoader}
      />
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
