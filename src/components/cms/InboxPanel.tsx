"use client";

import { useMemo, useState } from "react";
import { Check, CheckCheck, Copy, ExternalLink, Inbox, Mail, RefreshCw, Search, Star, Trash2 } from "lucide-react";
import { buildMailLinks } from "@/components/portfolio/ContactForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { InboxMessage } from "@/lib/messages-store";

interface Props {
  messages: InboxMessage[];
  onChange: (next: InboxMessage[]) => void;
}

export function InboxPanel({ messages, onChange }: Props) {
  const [filter, setFilter] = useState<"all" | "unread" | "starred">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<InboxMessage | null>(null);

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
      if (selected) {
        const updated = body.messages.find((m) => m.id === selected.id) ?? null;
        setSelected(updated);
      }
    }
  };

  const removeMessage = async (id: string) => {
    const res = await fetch(`/api/messages?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const body = (await res.json()) as { messages: InboxMessage[] };
      onChange(body.messages);
      if (selected?.id === id) setSelected(null);
    }
  };

  const openMessage = (msg: InboxMessage) => {
    setSelected(msg.read ? msg : { ...msg, read: true });
    if (!msg.read) {
      void patchMessage({ id: msg.id, read: true });
    }
  };

  const copySender = async (id: string, email: string) => {
    await navigator.clipboard.writeText(email);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const selectedLinks = selected
    ? buildMailLinks(
        selected.senderEmail,
        `Re: ${selected.subject}`,
        `\n\n--- Original message from ${selected.senderName} ---\n${selected.message}`,
      )
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | "unread" | "starred")}>
          <TabsList className="w-full flex-wrap bg-card sm:w-fit">
            <TabsTrigger value="all">All ({messages.length})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({messages.filter((m) => !m.read).length})</TabsTrigger>
            <TabsTrigger value="starred">Starred ({messages.filter((m) => m.starred).length})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
              Visitor messages submitted from your contact form or AI Agent appear here immediately.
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
              <Card
                key={msg.id}
                onClick={() => openMessage(msg)}
                className={`cursor-pointer transition-colors hover:border-primary/60 ${
                  !msg.read ? "border-primary/50 bg-card" : ""
                }`}
              >
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="font-heading text-base">{msg.subject}</CardTitle>
                      {!msg.read && <Badge>New</Badge>}
                    </div>
                    <div className="grid gap-0.5 text-xs text-muted-foreground">
                      <p className="truncate">
                        <span className="font-medium text-foreground">{msg.senderName}</span> ·{" "}
                        {new Date(msg.createdAt).toLocaleString()}
                      </p>
                      <p className="break-all font-mono text-[11px] text-primary/90">{msg.senderEmail}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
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
                <CardContent className="space-y-1.5">
                  <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
                    {msg.message}
                  </p>
                  <p className="font-mono text-[10px] text-primary">Click to view full message →</p>
                </CardContent>
                <CardFooter className="flex flex-wrap gap-2 pt-0" onClick={(e) => e.stopPropagation()}>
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
                    {copiedId === msg.id ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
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

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && selectedLinks && (
          <DialogContent className="max-w-lg border-border bg-card text-card-foreground">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-6">
                <DialogTitle className="font-heading text-xl">{selected.subject}</DialogTitle>
                {!selected.read && <Badge>New</Badge>}
              </div>
            </DialogHeader>

            <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">From:</span>
                <span className="font-semibold text-foreground">{selected.senderName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Email:</span>
                <span className="break-all font-mono text-primary">{selected.senderEmail}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Subject:</span>
                <span className="text-right font-medium text-foreground">{selected.subject}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Received:</span>
                <span>{new Date(selected.createdAt).toLocaleString()}</span>
              </div>
            </div>

            <div className="max-h-[45vh] overflow-y-auto rounded-xl border border-border bg-background/80 p-4">
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                {selected.message}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm">
                <a href={selectedLinks.gmailHref} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                  Reply in Gmail
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={selectedLinks.mailtoHref}>
                  <Mail className="mr-1.5 h-3.5 w-3.5" />
                  Mail App
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copySender(selected.id, selected.senderEmail)}
              >
                {copiedId === selected.id ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                {copiedId === selected.id ? "Copied" : "Copy Email"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto text-destructive hover:text-destructive"
                onClick={() => void removeMessage(selected.id)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
