import { Suspense } from "react";
import { connection } from "next/server";
import { AdminLogoLoader } from "@/components/cms/AdminLogoLoader";
import { CmsStudio } from "@/components/cms/CmsStudio";
import { readAiLogs } from "@/lib/ai-logs-store";
import { EMPTY_ANALYTICS, readAnalytics } from "@/lib/analytics-store";
import { isCmsAuthenticated } from "@/lib/auth";
import { readMessages } from "@/lib/messages-store";
import { readPortfolio } from "@/lib/portfolio-store";

async function DynamicAdmin() {
  await connection();
  const [authed, portfolio] = await Promise.all([isCmsAuthenticated(), readPortfolio()]);
  const logoUrl = portfolio.profile.logoUrl || portfolio.profile.heroPortrait;
  const ownerName = portfolio.profile.name;

  if (!authed) {
    return (
      <CmsStudio
        initialAuthed={false}
        initialData={null}
        initialTheme={portfolio.theme}
        initialLogoUrl={logoUrl}
        initialOwnerName={ownerName}
        initialMessages={[]}
        initialAiLogs={[]}
        initialAnalytics={EMPTY_ANALYTICS}
      />
    );
  }

  const [messages, aiLogs, analytics] = await Promise.all([
    readMessages(),
    readAiLogs(),
    readAnalytics(),
  ]);
  return (
    <CmsStudio
      initialAuthed={true}
      initialData={portfolio}
      initialTheme={portfolio.theme}
      initialLogoUrl={logoUrl}
      initialOwnerName={ownerName}
      initialMessages={messages}
      initialAiLogs={aiLogs}
      initialAnalytics={analytics}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLogoLoader />}>
      <DynamicAdmin />
    </Suspense>
  );
}
