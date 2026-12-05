"use client";

import { useMemo, useState } from "react";
import { Check, CheckCheck, Copy, ExternalLink, Inbox, Mail, RefreshCw, Search, Star, Trash2 } from "lucide-react";
import { buildMailLinks } from "@/components/portfolio/ContactForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MaskedAlertsConfig } from "@/lib/alerts-store";
import type { InboxMessage } from "@/lib/messages-store";
import { AdminPushNotificationsCard } from "./AdminPwaControls";
import { AlertsSettingsCard } from "./AlertsSettingsCard";

interface Props {
  messages: InboxMessage[];
  alertsConfig: MaskedAlertsConfig;
  onChange: (next: InboxMessage[]) => void;
}

export function InboxPanel({ messages, alertsConfig, onChange }: Props) {
  const [filter, setFilter] = useState<"all" | "unread" | "starred">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter === "unread" && m.read) return false;
      if (filter === "starred" && !m.starred) return false;
      if (!q) return true;
      return (
        m.senderName.toLowerCase().includes(q) ||
        m.senderEmail.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, filter, query]);

  const refresh = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      if (res.ok) {
        const body = (await res.json()) as { messages: InboxMessage[] };
        onChange(body.messages);
      }
    } finally {
      setLoading(false);
    }
  };

  const patchMessage = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const body = (await res.json()) as { messages: InboxMessage[] };
      onChange(body.messages);
    }
  };

  const removeMessage = async (id: string) => {
    const res = await fetch(`/api/messages?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const body = (await res.json()) as { messages: InboxMessage[] };
      onChange(body.messages);
    }
  };

  const copySender = async (id: string, email: string) => {
    await navigator.clipboard.writeText(email);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-6">
      <AdminPushNotificationsCard />
      <AlertsSettingsCard initialConfig={alertsConfig} />
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | "unread" | "starred")}>
          <TabsList className="bg-card">
            <TabsTrigger value="all">All ({messages.length})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({messages.filter((m) => !m.read).length})</TabsTrigger>
            <TabsTrigger value="starred">Starred ({messages.filter((m) => m.starred).length})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sender or subject..."
              className="pl-9"
            />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void patchMessage({ action: "markAllRead" })}
            disabled={messages.every((m) => m.read)}
          >
            <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
            Mark All Read
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-14 text-center">
          <CardContent className="flex flex-col items-center gap-2 text-muted-foreground">
            <Inbox className="h-9 w-9 text-primary" />
            <p className="font-medium text-foreground">No messages in this view</p>
            <p className="text-xs">
              Visitor messages submitted from your portfolio contact form appear here immediately.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filtered.map((msg) => {
            const { gmailHref, mailtoHref } = buildMailLinks(
              msg.senderEmail,
              `Re: ${msg.subject}`,
              `\n\n--- Original message from ${msg.senderName} ---\n${msg.message}`,
            );
            return (
              <Card key={msg.id} className={!msg.read ? "border-primary/50 bg-card" : ""}>
                <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="font-heading text-base">{msg.subject}</CardTitle>
                      {!msg.read && <Badge>New</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      From <span className="font-medium text-foreground">{msg.senderName}</span> ({msg.senderEmail}) ·{" "}
                      {new Date(msg.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => void patchMessage({ id: msg.id, starred: !msg.starred })}
                      title="Toggle star"
                    >
                      <Star className={`h-4 w-4 ${msg.starred ? "fill-primary text-primary" : ""}`} />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => void removeMessage(msg.id)}
                      title="Delete message"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                    {msg.message}
                  </p>
                </CardContent>
                <CardFooter className="flex flex-wrap gap-2 pt-0">
                  <Button asChild size="sm">
                    <a href={gmailHref} target="_blank" rel="noreferrer">
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                      Reply in Gmail
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <a href={mailtoHref}>
                      <Mail className="mr-1.5 h-3.5 w-3.5" />
                      Mail App
                    </a>
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => void copySender(msg.id, msg.senderEmail)}>
                    {copiedId === msg.id ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                    {copiedId === msg.id ? "Copied" : "Copy Email"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={() => void patchMessage({ id: msg.id, read: !msg.read })}
                  >
                    {msg.read ? "Mark Unread" : "Mark Read"}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
