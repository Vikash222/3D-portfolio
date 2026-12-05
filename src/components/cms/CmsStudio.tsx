"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, ExternalLink, FileText, LogOut, RotateCcw, Save, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AiChatLog } from "@/lib/ai-logs-store";
import type { AnalyticsData } from "@/lib/analytics-store";
import type { InboxMessage } from "@/lib/messages-store";
import { portfolioSchema, type PortfolioData } from "@/lib/portfolio-schema";
import { AdminLogoLoader, AdminOpeningSplash } from "./AdminLogoLoader";
import { AdminInstallButton } from "./AdminPwaControls";
import { AiLogsPanel } from "./AiLogsPanel";
import { AnalyticsSummaryCard } from "./AnalyticsSummaryCard";
import { CmsLogin } from "./CmsLogin";
import { IdCardPanel } from "./IdCardPanel";
import { InboxPanel } from "./InboxPanel";
import { MediaPanel } from "./MediaPanel";
import { ProfilePanel } from "./ProfilePanel";
import { ProjectsPanel } from "./ProjectsPanel";
import { ReferralsPanel } from "./ReferralsPanel";
import { SkillsAndTimelinePanel } from "./SkillsAndTimelinePanel";
import { ThemeLayoutPanel } from "./ThemeLayoutPanel";

interface CmsStudioProps {
  initialAuthed: boolean;
  initialData: PortfolioData | null;
  initialLogoUrl?: string;
  initialOwnerName?: string;
  initialMessages: InboxMessage[];
  initialAiLogs: AiChatLog[];
  initialAnalytics: AnalyticsData;
}

export function CmsStudio({
  initialAuthed,
  initialData,
  initialLogoUrl = "/images/vikash-closeup.jpg",
  initialOwnerName = "Vikash Kumar",
  initialMessages,
  initialAiLogs,
  initialAnalytics,
}: CmsStudioProps) {
  const [authed, setAuthed] = useState(initialAuthed);
  const [data, setData] = useState<PortfolioData | null>(initialData);
  const [messages, setMessages] = useState<InboxMessage[]>(initialMessages);
  const [aiLogs, setAiLogs] = useState<AiChatLog[]>(initialAiLogs);
  const [analytics, setAnalytics] = useState<AnalyticsData>(initialAnalytics);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/admin" }).catch(() => {});
    }
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam) {
      const t = setTimeout(() => setActiveTab(tabParam), 0);
      return () => clearTimeout(t);
    }
  }, []);

  const loadPortfolio = async () => {
    const [dataRes, msgRes, logRes, anRes] = await Promise.all([
      fetch("/api/portfolio", { cache: "no-store" }),
      fetch("/api/messages", { cache: "no-store" }),
      fetch("/api/ai-logs", { cache: "no-store" }),
      fetch("/api/analytics", { cache: "no-store" }),
    ]);
    if (dataRes.ok) {
      setData((await dataRes.json()) as PortfolioData);
      if (msgRes.ok) {
        const msgJson = (await msgRes.json()) as { messages: InboxMessage[] };
        setMessages(msgJson.messages);
      }
      if (logRes.ok) {
        const logJson = (await logRes.json()) as { logs: AiChatLog[] };
        setAiLogs(logJson.logs);
      }
      if (anRes.ok) setAnalytics((await anRes.json()) as AnalyticsData);
      setAuthed(true);
      setDirty(false);
    }
  };

  const updateDraft = (next: PortfolioData) => {
    setData(next);
    setDirty(true);
    setStatus("");
  };

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    setStatus("");
    try {
      const res = await fetch("/api/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = (await res.json()) as { data?: PortfolioData; error?: string };
      if (!res.ok || !body.data) {
        setStatus(body.error ?? "Save failed");
        return;
      }
      setData(body.data);
      setDirty(false);
      setStatus("Saved & published to live portfolio");
    } catch {
      setStatus("Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const res = await fetch("/api/portfolio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    if (res.ok) {
      const body = (await res.json()) as { data: PortfolioData };
      setData(body.data);
      setDirty(false);
      setStatus("Reset to original PDF resume data");
    }
    setResetOpen(false);
  };

  const handleExport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vikash-portfolio-cms.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = portfolioSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        setStatus("Invalid portfolio JSON format");
        return;
      }
      updateDraft(parsed.data);
      setStatus("Imported JSON into draft — click Save All Changes to publish");
    } catch {
      setStatus("Failed to parse JSON file");
    } finally {
      e.target.value = "";
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setAuthed(false);
    setData(null);
    setMessages([]);
    setAiLogs([]);
  };

  const brandLogo = data?.profile.logoUrl || data?.profile.heroPortrait || initialLogoUrl;
  const brandName = data?.profile.name || initialOwnerName;

  if (!authed) {
    return (
      <>
        <AdminOpeningSplash logoUrl={brandLogo} name={brandName} />
        <CmsLogin
          logoUrl={brandLogo}
          ownerName={brandName}
          onSuccess={() => void loadPortfolio()}
        />
      </>
    );
  }
  if (!data) {
    return <AdminLogoLoader logoUrl={brandLogo} name={brandName} />;
  }

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <AdminOpeningSplash logoUrl={brandLogo} name={brandName} />
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src={brandLogo}
              alt={brandName}
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full border border-primary/60 bg-black object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-heading text-base font-bold sm:text-lg">{brandName}</h1>
              <p className="truncate text-xs text-muted-foreground">
                {status || (dirty ? "Unsaved edits" : `Last published ${new Date(data.updatedAt).toLocaleString()}`)}
              </p>
            </div>
            {dirty && <Badge variant="secondary" className="shrink-0">Draft Modified</Badge>}
          </div>
          <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
            <AdminInstallButton />
            <Button type="button" variant="outline" size="sm" onClick={handleExport}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export
            </Button>
            <Button asChild variant="outline" size="sm">
              <label className="cursor-pointer">
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Import
                <input type="file" accept="application/json" className="hidden" onChange={handleImport} />
              </label>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setResetOpen(true)}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reset
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/resume" target="_blank">
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Resume
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/" target="_blank">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                View Live
              </Link>
            </Button>
            <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save & Publish"}
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={handleLogout} title="Sign Out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <AnalyticsSummaryCard analytics={analytics} onChange={setAnalytics} />
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex w-full flex-wrap justify-start gap-1.5 bg-card p-1.5">
            <TabsTrigger value="profile" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Profile & Portraits</TabsTrigger>
            <TabsTrigger value="theme" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Theme & Sections</TabsTrigger>
            <TabsTrigger value="projects" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Projects ({data.projects.length})</TabsTrigger>
            <TabsTrigger value="skills" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Skills, Education & Honors</TabsTrigger>
            <TabsTrigger value="media" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Media ({data.media.length})</TabsTrigger>
            <TabsTrigger value="referrals" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Referrals ({data.referrals.length})</TabsTrigger>
            <TabsTrigger value="id-card" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Contact Card</TabsTrigger>
            <TabsTrigger value="inbox" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">
              Inbox ({messages.filter((m) => !m.read).length > 0 ? `${messages.filter((m) => !m.read).length} new` : messages.length})
            </TabsTrigger>
            <TabsTrigger value="ai-logs" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">AI Questions ({aiLogs.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <ProfilePanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="theme">
            <ThemeLayoutPanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="projects">
            <ProjectsPanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="skills">
            <SkillsAndTimelinePanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="media">
            <MediaPanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="referrals">
            <ReferralsPanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="id-card">
            <IdCardPanel data={data} onChange={updateDraft} />
          </TabsContent>
          <TabsContent value="inbox">
            <InboxPanel messages={messages} onChange={setMessages} />
          </TabsContent>
          <TabsContent value="ai-logs">
            <AiLogsPanel logs={aiLogs} onChange={setAiLogs} />
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Portfolio to PDF Defaults?</DialogTitle>
            <DialogDescription>
              This restores all text, projects, skills, and themes back to the original resume seed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleReset}>
              Confirm Reset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
