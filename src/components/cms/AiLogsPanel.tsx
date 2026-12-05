"use client";

import { useMemo, useState } from "react";
import { Bot, MessageSquare, Mic, RefreshCw, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AiChatLog } from "@/lib/ai-logs-store";

interface Props {
  logs: AiChatLog[];
  onChange: (next: AiChatLog[]) => void;
}

export function AiLogsPanel({ logs, onChange }: Props) {
  const [filter, setFilter] = useState<"all" | "text" | "voice" | "gemini">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selected, setSelected] = useState<AiChatLog | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (filter === "text" && log.inputMode !== "text") return false;
      if (filter === "voice" && log.inputMode !== "voice") return false;
      if (filter === "gemini" && log.engine !== "gemini") return false;
      if (!q) return true;
      return log.question.toLowerCase().includes(q) || log.reply.toLowerCase().includes(q);
    });
  }, [logs, filter, query]);

  const refresh = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai-logs", { cache: "no-store" });
      if (res.ok) {
        const body = (await res.json()) as { logs: AiChatLog[] };
        onChange(body.logs);
      }
    } finally {
      setLoading(false);
    }
  };

  const removeLog = async (id: string) => {
    const res = await fetch(`/api/ai-logs?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const body = (await res.json()) as { logs: AiChatLog[] };
      onChange(body.logs);
    }
  };

  const clearAll = async () => {
    const res = await fetch("/api/ai-logs?all=1", { method: "DELETE" });
    if (res.ok) onChange([]);
    setConfirmOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | "text" | "voice" | "gemini")}>
          <TabsList className="w-full flex-wrap bg-card sm:w-fit">
            <TabsTrigger value="all">All ({logs.length})</TabsTrigger>
            <TabsTrigger value="text">Text ({logs.filter((l) => l.inputMode === "text").length})</TabsTrigger>
            <TabsTrigger value="voice">Voice ({logs.filter((l) => l.inputMode === "voice").length})</TabsTrigger>
            <TabsTrigger value="gemini">Gemini ({logs.filter((l) => l.engine === "gemini").length})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions or replies..."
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
            onClick={() => setConfirmOpen(true)}
            disabled={logs.length === 0}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Clear All
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-14 text-center">
          <CardContent className="flex flex-col items-center gap-2 text-muted-foreground">
            <Bot className="h-9 w-9 text-primary" />
            <p className="font-medium text-foreground">No AI questions logged yet</p>
            <p className="text-xs">Questions asked via text or voice on your AI Twin bot will appear here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filtered.map((log) => (
            <Card
              key={log.id}
              onClick={() => setSelected(log)}
              className="cursor-pointer transition-colors hover:border-primary/60"
            >
              <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={log.inputMode === "voice" ? "default" : "secondary"} className="gap-1 text-[10px]">
                      {log.inputMode === "voice" ? <Mic className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
                      {log.inputMode}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {log.engine}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                  <CardTitle className="font-heading text-base leading-snug">&ldquo;{log.question}&rdquo;</CardTitle>
                </div>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    void removeLog(log.id);
                  }}
                  title="Delete entry"
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                </Button>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-3 rounded-lg border border-border bg-background/60 p-3 text-sm leading-relaxed text-muted-foreground">
                  {log.reply}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className="max-w-lg border-border bg-card text-card-foreground">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={selected.inputMode === "voice" ? "default" : "secondary"} className="text-[10px]">
                  {selected.inputMode}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {selected.engine}
                </Badge>
                <span className="text-xs text-muted-foreground">{new Date(selected.createdAt).toLocaleString()}</span>
              </div>
              <DialogTitle className="pt-2 font-heading text-lg leading-snug">{selected.question}</DialogTitle>
            </DialogHeader>
            <div className="max-h-[45vh] overflow-y-auto rounded-xl border border-border bg-background/80 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words">
              {selected.reply}
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear All AI Question Logs?</DialogTitle>
            <DialogDescription>
              This permanently removes all saved visitor questions and AI replies from your CMS history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void clearAll()}>
              Clear History
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
