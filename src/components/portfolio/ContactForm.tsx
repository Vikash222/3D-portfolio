"use client";

import { useState, type FormEvent } from "react";
import { Check, Copy, ExternalLink, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function buildMailLinks(email: string, subject = "", body = "") {
  const qs = new URLSearchParams();
  if (subject) qs.set("subject", subject);
  if (body) qs.set("body", body);
  const mailtoHref = `mailto:${email}${qs.toString() ? `?${qs.toString()}` : ""}`;

  const gmailQs = new URLSearchParams({ view: "cm", fs: "1", to: email });
  if (subject) gmailQs.set("su", subject);
  if (body) gmailQs.set("body", body);
  const gmailHref = `https://mail.google.com/mail/?${gmailQs.toString()}`;
  return { mailtoHref, gmailHref };
}

export function ContactForm({ email, recipientName }: { email: string; recipientName: string }) {
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const { mailtoHref, gmailHref } = buildMailLinks(
    email,
    subject || `Inquiry for ${recipientName}`,
    message,
  );

  const copyEmail = async () => {
    await navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError("");
    setSent(false);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName, senderEmail, subject, message }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setError(body.error ?? "Failed to send message.");
        return;
      }
      setSent(true);
      setSenderName("");
      setSenderEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <a href={gmailHref} target="_blank" rel="noreferrer">
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
            Open in Gmail
          </a>
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={mailtoHref}>
            <Mail className="mr-1.5 h-3.5 w-3.5" />
            Mail App
          </a>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={copyEmail}>
          {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
          {copied ? "Copied Email" : email}
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="cf-name">Your Name</Label>
            <Input
              id="cf-name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Recruiter / Founder"
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cf-email">Your Email</Label>
            <Input
              id="cf-email"
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="cf-subject">Subject</Label>
          <Input
            id="cf-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="SWE Internship / Project Collaboration"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cf-message">Message</Label>
          <Textarea
            id="cf-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message here — delivered straight to the CMS Inbox."
            required
          />
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        {sent && (
          <p className="text-xs font-medium text-emerald-400">
            Message sent! Delivered directly to {recipientName}&apos;s CMS Inbox.
          </p>
        )}
        <Button type="submit" className="w-full sm:w-auto" disabled={sending}>
          <Send className="mr-2 h-4 w-4" />
          {sending ? "Sending..." : "Send Direct Message"}
        </Button>
      </form>
    </div>
  );
}

export function EmailDialogButton({ email, recipientName }: { email: string; recipientName: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="lg">
          <Mail className="mr-2 h-4 w-4 text-primary" />
          {email}
        </Button>
      </DialogTrigger>
      <DialogContent className="border-border bg-card text-card-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Contact {recipientName}</DialogTitle>
          <DialogDescription>
            Send a message straight to the portfolio inbox, compose in Gmail, or open your mail app.
          </DialogDescription>
        </DialogHeader>
        <ContactForm email={email} recipientName={recipientName} />
      </DialogContent>
    </Dialog>
  );
}
