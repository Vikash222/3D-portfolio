"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Briefcase, CalendarClock, CheckCircle2, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { JdMatchResult } from "@/lib/assistant-engine";

export function QuickCallbackCard({
  recipientName,
  initialNote = "",
  onClose,
}: {
  recipientName: string;
  initialNote?: string;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(
    initialNote ? "Job Role Match Inquiry" : "Callback Request",
  );
  const [contactSlot, setContactSlot] = useState("");
  const [details, setDetails] = useState(initialNote);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setErr("");
    const formattedMessage = [
      details.trim() || "Hi, I would like to connect regarding an opportunity.",
      ...(contactSlot.trim() ? [`Phone / Preferred Time: ${contactSlot.trim()}`] : []),
      "Sent via Portfolio AI Agent",
    ].join("\n\n");

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: name.trim(),
          senderEmail: email.trim(),
          subject: subject.trim() || "Callback Request",
          message: formattedMessage,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(body.error ?? "Please enter valid name, email, and subject.");
        return;
      }
      setSent(true);
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-primary/40 bg-background/90 p-3 text-xs">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-heading font-semibold text-primary">
          <CalendarClock className="h-3.5 w-3.5" />
          Quick Callback with {recipientName}
        </span>
        <Button type="button" size="icon-xs" variant="ghost" onClick={onClose} aria-label="Close callback card">
          <X className="h-3 w-3" />
        </Button>
      </div>
      {sent ? (
        <p className="flex items-center gap-1.5 text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Message sent cleanly to {recipientName}&apos;s Inbox!
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name / Company"
            className="h-8 text-xs"
            required
          />
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your Email Address"
            className="h-8 text-xs"
            required
          />
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject / Role"
            className="h-8 text-xs"
            required
          />
          <Input
            value={contactSlot}
            onChange={(e) => setContactSlot(e.target.value)}
            placeholder="Phone or Best Time (optional)"
            className="h-8 text-xs"
          />
          <Textarea
            rows={2}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Write your message or role details..."
            className="text-xs"
            required
          />
          {err && <p className="text-[11px] text-destructive">{err}</p>}
          <Button type="submit" size="xs" disabled={sending} className="w-full">
            {sending ? "Sending..." : "Send Message"}
          </Button>
        </form>
      )}
    </div>
  );
}

export function JdMatchPanel({
  loading,
  result,
  summaryText,
  onAnalyze,
  onInspectProject,
  onBookCallback,
}: {
  loading: boolean;
  result: JdMatchResult | null;
  summaryText: string;
  onAnalyze: (jdText: string) => void;
  onInspectProject: (projectId: string) => void;
  onBookCallback: (roleSummary: string) => void;
}) {
  const [jdText, setJdText] = useState("");

  return (
    <div className="space-y-3 p-3 text-xs">
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 font-heading font-semibold">
          <Briefcase className="h-3.5 w-3.5 text-primary" />
          Recruiter Job Description Matcher
        </p>
        <Textarea
          rows={3}
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="Paste any SWE, Full-Stack, Flutter, or AI/ML Job Description (min 10 chars)..."
          className="text-xs"
        />
        <Button
          type="button"
          size="xs"
          disabled={loading || jdText.trim().length < 10}
          onClick={() => onAnalyze(jdText)}
          className="w-full"
        >
          <Sparkles className="mr-1.5 h-3 w-3" />
          {loading ? "Analyzing Fit..." : "Score Fit Against Portfolio"}
        </Button>
      </div>

      {result && (
        <div className="space-y-2.5 rounded-2xl border border-primary/35 bg-background/80 p-3">
          <div className="flex items-center justify-between">
            <Badge className="font-mono text-xs">{result.score}% Match</Badge>
            <span className="font-medium text-emerald-400">{result.verdict}</span>
          </div>
          {summaryText && <p className="leading-relaxed text-muted-foreground">{summaryText}</p>}
          {result.matchedSkills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {result.matchedSkills.map((s) => (
                <Badge key={s} variant="outline" className="text-[10px]">
                  {s}
                </Badge>
              ))}
            </div>
          )}
          {result.recommendedProjects.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Relevant Builds</p>
              <div className="flex flex-wrap gap-1.5">
                {result.recommendedProjects.map((p) => (
                  <Button
                    key={p.id}
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() => onInspectProject(p.id)}
                    className="h-6 text-[10px]"
                  >
                    {p.title}
                    <ArrowUpRight className="ml-1 h-3 w-3" />
                  </Button>
                ))}
              </div>
            </div>
          )}
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => onBookCallback(`JD Fit (${result.score}%): ${jdText.slice(0, 120)}`)}
            className="w-full"
          >
            Request Callback for This Role
          </Button>
        </div>
      )}
    </div>
  );
}
