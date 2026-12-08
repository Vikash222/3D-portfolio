"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CreditCard,
  ExternalLink,
  FileText,
  FolderGit2,
  GraduationCap,
  ImageIcon,
  Mail,
  Palette,
  QrCode,
  User,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import type { AiChatLog } from "@/lib/ai-logs-store";
import type { AnalyticsData } from "@/lib/analytics-store";
import type { InboxMessage } from "@/lib/messages-store";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { THEME_PRESETS } from "@/lib/themes";
import { AdminPushNotificationsCard } from "./AdminPwaControls";
import { AnalyticsSummaryCard } from "./AnalyticsSummaryCard";

interface CmsHomeScreenProps {
  data: PortfolioData;
  messages: InboxMessage[];
  aiLogs: AiChatLog[];
  analytics: AnalyticsData;
  onAnalyticsChange: (next: AnalyticsData) => void;
  onNavigate: (tab: string) => void;
  onToggleAvailability: (available: boolean) => void;
}

export function CmsHomeScreen({
  data,
  messages,
  aiLogs,
  analytics,
  onAnalyticsChange,
  onNavigate,
  onToggleAvailability,
}: CmsHomeScreenProps) {
  const unreadCount = messages.filter((m) => !m.read).length;
  const recentMessages = messages.slice(0, 2);
  const firstName = data.profile.name.split(" ")[0] || "Vikash";
  const activeTheme = THEME_PRESETS[data.theme.presetId]?.name.split("&")[0]?.trim() || "Custom";

  const quickTiles = [
    {
      id: "inbox",
      title: "Inbox",
      subtitle: "Messages & replies",
      badge: unreadCount > 0 ? `${unreadCount} new` : `${messages.length}`,
      highlight: unreadCount > 0,
      icon: Mail,
    },
    {
      id: "projects",
      title: "Projects",
      subtitle: "Builds & links",
      badge: `${data.projects.length}`,
      icon: FolderGit2,
    },
    {
      id: "theme",
      title: "Theme & Layout",
      subtitle: activeTheme,
      badge: "Style",
      icon: Palette,
    },
    {
      id: "profile",
      title: "Profile & Stats",
      subtitle: "Bio, hero stats & CV",
      badge: `${data.metrics.length}`,
      icon: User,
    },
    {
      id: "skills",
      title: "Skills & Edu",
      subtitle: "Stack & honors",
      badge: `${data.skills.length}`,
      icon: GraduationCap,
    },
    {
      id: "media",
      title: "Media Library",
      subtitle: "Images & PDFs",
      badge: `${data.media.length}`,
      icon: ImageIcon,
    },
    {
      id: "id-card",
      title: "Contact Card",
      subtitle: "QR & digital pass",
      icon: QrCode,
    },
    {
      id: "referrals",
      title: "Referrals",
      subtitle: "Recommendations",
      badge: `${data.referrals.length}`,
      icon: Users,
    },
    {
      id: "ai-logs",
      title: "AI Questions",
      subtitle: "Visitor Q&A logs",
      badge: `${aiLogs.length}`,
      icon: Bot,
    },
  ];

  return (
    <div className="space-y-5">
      <Card className="border-primary/25 bg-card/85">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-lg font-bold sm:text-xl">Welcome, {firstName}</h2>
                <Badge variant="outline" className="text-[11px]">{activeTheme}</Badge>
              </div>
              <p className="line-clamp-1 text-xs text-muted-foreground sm:text-sm">{data.profile.roleLine}</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1.5 text-xs">
              <span className="font-medium">Open to Roles</span>
              <Switch checked={data.profile.isAvailable} onCheckedChange={onToggleAvailability} />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Button asChild variant="secondary" size="sm" className="h-9 px-2 text-xs">
              <Link href="/" target="_blank">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5 shrink-0 text-primary" />
                Live Site
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm" className="h-9 px-2 text-xs">
              <Link href="/card" target="_blank">
                <CreditCard className="mr-1.5 h-3.5 w-3.5 shrink-0 text-primary" />
                My Card
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm" className="h-9 px-2 text-xs">
              <Link href="/resume" target="_blank">
                <FileText className="mr-1.5 h-3.5 w-3.5 shrink-0 text-primary" />
                Resume
              </Link>
            </Button>
          </div>

          {data.metrics.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {data.metrics.slice(0, 4).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onNavigate("profile")}
                  className="rounded-lg border border-border/80 bg-background/50 px-2.5 py-2 text-left transition hover:border-primary/45 active:scale-[0.98]"
                >
                  <p className="font-heading text-sm font-bold text-primary">{m.value}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{m.label}</p>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className={unreadCount > 0 ? "border-primary/40 bg-primary/5" : "bg-card/80"}>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-primary" />
            <CardTitle className="font-heading text-sm sm:text-base">Recent Inbox</CardTitle>
            <Badge variant={unreadCount > 0 ? "default" : "secondary"} className="text-[11px]">
              {unreadCount > 0 ? `${unreadCount} unread` : `${messages.length} total`}
            </Badge>
          </div>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onNavigate("inbox")}>
            Open Inbox
            <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-2 pt-0">
          {recentMessages.length === 0 ? (
            <p className="text-xs text-muted-foreground">No visitor messages yet.</p>
          ) : (
            recentMessages.map((msg) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => onNavigate("inbox")}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/50 px-3 py-2 text-left transition hover:border-primary/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {!msg.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    <p className="truncate text-xs font-semibold sm:text-sm">{msg.senderName}</p>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{msg.subject}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {new Date(msg.createdAt).toLocaleDateString()}
                </span>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <div className="space-y-2.5">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Manage Portfolio Sections
        </p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {quickTiles.map(({ id, title, subtitle, badge, highlight, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="flex flex-col items-start gap-2.5 rounded-xl border border-border bg-card/80 p-3.5 text-left transition hover:border-primary/45 active:scale-[0.98]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                {badge && (
                  <Badge variant={highlight ? "default" : "secondary"} className="text-[11px]">
                    {badge}
                  </Badge>
                )}
              </div>
              <div className="min-w-0 w-full">
                <p className="truncate font-heading text-sm font-semibold">{title}</p>
                <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <AnalyticsSummaryCard analytics={analytics} onChange={onAnalyticsChange} />
      <AdminPushNotificationsCard />
    </div>
  );
}
