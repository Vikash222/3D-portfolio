import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Portfolio CMS",
  robots: { index: false, follow: false },
};
import { CmsStudio } from "@/components/cms/CmsStudio";
import { readAiLogs } from "@/lib/ai-logs-store";
import { DEFAULT_ALERTS_CONFIG, maskAlertsConfig, readAlertsConfig } from "@/lib/alerts-store";
import { EMPTY_ANALYTICS, readAnalytics } from "@/lib/analytics-store";
import { isCmsAuthenticated } from "@/lib/auth";
import { readMessages } from "@/lib/messages-store";
import { readPortfolio } from "@/lib/portfolio-store";

async function DynamicAdmin() {
  await connection();
  const authed = await isCmsAuthenticated();
  if (!authed) {
    return (
      <CmsStudio
        initialAuthed={false}
        initialData={null}
        initialMessages={[]}
        initialAiLogs={[]}
        initialAnalytics={EMPTY_ANALYTICS}
        initialAlerts={maskAlertsConfig(DEFAULT_ALERTS_CONFIG)}
      />
    );
  }
  const [data, messages, aiLogs, analytics, alerts] = await Promise.all([
    readPortfolio(),
    readMessages(),
    readAiLogs(),
    readAnalytics(),
    readAlertsConfig(),
  ]);
  return (
    <CmsStudio
      initialAuthed={true}
      initialData={data}
      initialMessages={messages}
      initialAiLogs={aiLogs}
      initialAnalytics={analytics}
      initialAlerts={maskAlertsConfig(alerts)}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="dark flex min-h-screen items-center justify-center bg-background font-mono text-sm text-primary">
          Loading CMS Studio...
        </div>
      }
    >
      <DynamicAdmin />
    </Suspense>
  );
}
