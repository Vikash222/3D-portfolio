import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PrintableResume } from "@/components/portfolio/PrintableResume";
import { readLivePortfolio, readPortfolio } from "@/lib/portfolio-store";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const data = await readPortfolio();
  return {
    title: `${data.profile.name} — Resume`,
    description: `Live CMS-synced resume for ${data.profile.name}`,
    alternates: { canonical: "/resume" },
  };
}

async function DynamicResume() {
  await connection();
  const data = await readLivePortfolio();
  return <PrintableResume data={data} />;
}

export default function ResumePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-neutral-100 font-mono text-sm text-neutral-600">
          Loading synced resume...
        </div>
      }
    >
      <DynamicResume />
    </Suspense>
  );
}
