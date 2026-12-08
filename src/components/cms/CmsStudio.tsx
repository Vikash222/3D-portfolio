"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  Home,
  LogOut,
  Mail,
  Palette,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Upload,
  User,
} from "lucide-react";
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
import { DEFAULT_PORTFOLIO } from "@/lib/default-portfolio";
import type { InboxMessage } from "@/lib/messages-store";
import { portfolioSchema, type PortfolioData } from "@/lib/portfolio-schema";
import { PortfolioThemeWrapper } from "../portfolio/PortfolioThemeWrapper";
import { AdminLogoLoader, AdminOpeningSplash } from "./AdminLogoLoader";
import { AdminInstallButton } from "./AdminPwaControls";
import { AiLogsPanel } from "./AiLogsPanel";
import { CmsHomeScreen } from "./CmsHomeScreen";
import { CmsLogin } from "./CmsLogin";
import { IdCardPanel } from "./IdCardPanel";
import { InboxPanel } from "./InboxPanel";
import { MediaPanel } from "./MediaPanel";
import { ProfilePanel } from "./ProfilePanel";
import { ProjectsPanel } from "./ProjectsPanel";
import { ReferralsPanel } from "./ReferralsPanel";
import { SkillsAndTimelinePanel } from "./SkillsAndTimelinePanel";
import { ThemeLayoutPanel } from "./ThemeLayoutPanel";

const SECTION_TITLES: Record<string, string> = {
  home: "Home",
  profile: "Profile & Portraits",
  theme: "Theme & Sections",
  projects: "Projects",
  skills: "Skills, Education & Honors",
  media: "Media Library",
  referrals: "Referrals",
  "id-card": "Contact Card",
  inbox: "Inbox",
  "ai-logs": "AI Questions",
};

interface CmsStudioProps {
  initialAuthed: boolean;
  initialData: PortfolioData | null;
  initialTheme?: PortfolioData["theme"];
  initialLogoUrl?: string;
  initialOwnerName?: string;
  initialMessages: InboxMessage[];
  initialAiLogs: AiChatLog[];
  initialAnalytics: AnalyticsData;
}

export function CmsStudio({
  initialAuthed,
  initialData,
  initialTheme = DEFAULT_PORTFOLIO.theme,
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
  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("home");

  const switchTab = (nextTab: string) => {
    setActiveTab(nextTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/admin" }).catch(() => {});
    }
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam && tabParam in SECTION_TITLES) {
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
  const activeTheme = data?.theme ?? initialTheme;
  const unreadInboxCount = messages.filter((m) => !m.read).length;

  const mobileNavItems = [
    { id: "home", label: "Home", icon: Home },
    { id: "inbox", label: "Inbox", icon: Mail, badge: unreadInboxCount },
    { id: "projects", label: "Projects", icon: FolderGit2 },
    { id: "theme", label: "Theme", icon: Palette },
    { id: "profile", label: "Profile", icon: User },
  ];

  if (!authed) {
    return (
      <PortfolioThemeWrapper theme={activeTheme}>
        <AdminOpeningSplash logoUrl={brandLogo} name={brandName} />
        <CmsLogin
          logoUrl={brandLogo}
          ownerName={brandName}
          onSuccess={() => void loadPortfolio()}
        />
      </PortfolioThemeWrapper>
    );
  }
  if (!data) {
    return (
      <PortfolioThemeWrapper theme={activeTheme}>
        <AdminLogoLoader logoUrl={brandLogo} name={brandName} />
      </PortfolioThemeWrapper>
    );
  }

  return (
    <PortfolioThemeWrapper theme={activeTheme}>
      <AdminOpeningSplash logoUrl={brandLogo} name={brandName} />
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Image
              src={brandLogo}
              alt={brandName}
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full border border-primary/60 bg-black object-cover object-top"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-heading text-sm font-bold sm:text-lg">{brandName}</h1>
                {dirty && <Badge variant="secondary" className="hidden shrink-0 sm:inline-flex">Draft</Badge>}
              </div>
              <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                {status || (dirty ? "Unsaved changes — tap Save" : "CMS Studio · Ready")}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden items-center gap-1.5 md:flex">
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
            </div>

            <Button type="button" size="sm" variant={dirty ? "default" : "secondary"} onClick={handleSave} disabled={saving}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              <span className="sm:hidden">{saving ? "Saving" : dirty ? "Save*" : "Save"}</span>
              <span className="hidden sm:inline">{saving ? "Saving..." : "Save & Publish"}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setToolsOpen(true)}
              title="Tools & Backup"
              className="md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>

            <Button type="button" variant="ghost" size="icon" onClick={handleLogout} title="Sign Out" className="hidden md:inline-flex">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-5 sm:px-6 md:pb-10 md:pt-7">
        <Tabs value={activeTab} onValueChange={switchTab} className="space-y-5">
          {activeTab !== "home" && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card/70 px-3 py-2 md:hidden">
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => switchTab("home")}>
                <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                Home
              </Button>
              <span className="truncate font-heading text-xs font-semibold text-primary">
                {SECTION_TITLES[activeTab] ?? activeTab}
              </span>
            </div>
          )}

          <TabsList className="hidden w-full flex-wrap justify-start gap-1.5 bg-card p-1.5 md:flex">
            <TabsTrigger value="home" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Home</TabsTrigger>
            <TabsTrigger value="profile" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Profile & Portraits</TabsTrigger>
            <TabsTrigger value="theme" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Theme & Sections</TabsTrigger>
            <TabsTrigger value="projects" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Projects ({data.projects.length})</TabsTrigger>
            <TabsTrigger value="skills" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Skills, Education & Honors</TabsTrigger>
            <TabsTrigger value="media" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Media ({data.media.length})</TabsTrigger>
            <TabsTrigger value="referrals" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Referrals ({data.referrals.length})</TabsTrigger>
            <TabsTrigger value="id-card" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">Contact Card</TabsTrigger>
            <TabsTrigger value="inbox" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">
              Inbox ({unreadInboxCount > 0 ? `${unreadInboxCount} new` : messages.length})
            </TabsTrigger>
            <TabsTrigger value="ai-logs" className="flex-none px-2.5 py-1.5 text-xs sm:text-sm">AI Questions ({aiLogs.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="home">
            <CmsHomeScreen
              data={data}
              messages={messages}
              aiLogs={aiLogs}
              analytics={analytics}
              onAnalyticsChange={setAnalytics}
              onNavigate={switchTab}
              onToggleAvailability={(available) =>
                updateDraft({ ...data, profile: { ...data.profile, isAvailable: available } })
              }
            />
          </TabsContent>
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

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {mobileNavItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {typeof badge === "number" && badge > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <Dialog open={toolsOpen} onOpenChange={setToolsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>CMS Tools &amp; Backup</DialogTitle>
            <DialogDescription>
              Install the app, preview pages, back up JSON, or sign out.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <AdminInstallButton />
            <Button asChild variant="outline" className="justify-start">
              <Link href="/" target="_blank" onClick={() => setToolsOpen(false)}>
                <ExternalLink className="mr-2 h-4 w-4" />
                View Live Portfolio
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link href="/resume" target="_blank" onClick={() => setToolsOpen(false)}>
                <FileText className="mr-2 h-4 w-4" />
                Open Resume Preview
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              onClick={() => {
                handleExport();
                setToolsOpen(false);
              }}
            >
              <Download className="mr-2 h-4 w-4" />
              Export Backup JSON
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <label className="cursor-pointer">
                <Upload className="mr-2 h-4 w-4" />
                Import Backup JSON
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    void handleImport(e);
                    setToolsOpen(false);
                  }}
                />
              </label>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-start text-amber-600 dark:text-amber-400"
              onClick={() => {
                setToolsOpen(false);
                setResetOpen(true);
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset to Default Resume
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="justify-start"
              onClick={() => {
                setToolsOpen(false);
                void handleLogout();
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
    </PortfolioThemeWrapper>
  );
}
