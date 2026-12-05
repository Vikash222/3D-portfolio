"use client";

import { useState } from "react";
import { Bell, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { MaskedAlertsConfig } from "@/lib/alerts-store";

interface Props {
  initialConfig: MaskedAlertsConfig;
}

export function AlertsSettingsCard({ initialConfig }: Props) {
  const [cfg, setCfg] = useState(initialConfig);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [feedback, setFeedback] = useState("");

  const save = async () => {
    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch("/api/alerts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: cfg.enabled,
          provider: cfg.provider,
          recipientEmail: cfg.recipientEmail,
          smtpHost: cfg.smtpHost,
          smtpPort: Number(cfg.smtpPort) || 465,
          smtpUser: cfg.smtpUser,
          ...(cfg.smtpPass ? { smtpPass: cfg.smtpPass } : {}),
          ...(cfg.resendApiKey ? { resendApiKey: cfg.resendApiKey } : {}),
          resendFrom: cfg.resendFrom,
          webhookUrl: cfg.webhookUrl,
        }),
      });
      const body = (await res.json()) as { config?: MaskedAlertsConfig; error?: string };
      if (!res.ok || !body.config) {
        setFeedback(body.error ?? "Failed to save alert settings");
        return;
      }
      setCfg(body.config);
      setFeedback("Alert settings saved.");
    } finally {
      setSaving(false);
    }
  };

  const verifyAlert = async () => {
    setVerifying(true);
    setFeedback("");
    try {
      const res = await fetch("/api/alerts", { method: "POST" });
      const body = (await res.json()) as { status?: string; config?: MaskedAlertsConfig };
      if (body.config) setCfg(body.config);
      setFeedback(body.status ?? "Verification completed");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 font-heading text-lg">
            <Bell className="h-4 w-4 text-primary" />
            Instant Inbox Email Alerts
          </CardTitle>
          <CardDescription>
            Get notified immediately when someone submits the portfolio contact form.
          </CardDescription>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="font-mono text-[11px]">
            {cfg.lastStatus}
          </Badge>
          <Switch
            checked={cfg.enabled}
            onCheckedChange={(v) => setCfg({ ...cfg, enabled: v })}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Delivery Provider</Label>
            <Select
              value={cfg.provider}
              onValueChange={(v) => setCfg({ ...cfg, provider: v as MaskedAlertsConfig["provider"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="smtp">Gmail / Custom SMTP</SelectItem>
                <SelectItem value="resend">Resend Email API</SelectItem>
                <SelectItem value="webhook">Discord / Slack / Custom Webhook</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="al-recipient">Alert Recipient Email</Label>
            <Input
              id="al-recipient"
              type="email"
              value={cfg.recipientEmail}
              onChange={(e) => setCfg({ ...cfg, recipientEmail: e.target.value })}
            />
          </div>
        </div>

        {cfg.provider === "smtp" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="al-host">SMTP Host</Label>
              <Input
                id="al-host"
                value={cfg.smtpHost}
                onChange={(e) => setCfg({ ...cfg, smtpHost: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="al-port">SMTP Port</Label>
              <Input
                id="al-port"
                type="number"
                value={cfg.smtpPort}
                onChange={(e) => setCfg({ ...cfg, smtpPort: Number(e.target.value) || 465 })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="al-user">SMTP Username</Label>
              <Input
                id="al-user"
                value={cfg.smtpUser}
                onChange={(e) => setCfg({ ...cfg, smtpUser: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="al-pass">
                App Password {cfg.hasSmtpPass ? "(saved)" : ""}
              </Label>
              <Input
                id="al-pass"
                type="password"
                value={cfg.smtpPass}
                onChange={(e) => setCfg({ ...cfg, smtpPass: e.target.value })}
                placeholder={cfg.hasSmtpPass ? "•••••••• (leave blank to keep)" : "16-char Gmail App Password"}
              />
            </div>
          </div>
        )}

        {cfg.provider === "resend" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="al-rkey">
                Resend API Key {cfg.hasResendApiKey ? "(saved)" : ""}
              </Label>
              <Input
                id="al-rkey"
                type="password"
                value={cfg.resendApiKey}
                onChange={(e) => setCfg({ ...cfg, resendApiKey: e.target.value })}
                placeholder={cfg.hasResendApiKey ? "•••••••• (leave blank to keep)" : "re_..."}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="al-rfrom">From Address</Label>
              <Input
                id="al-rfrom"
                value={cfg.resendFrom}
                onChange={(e) => setCfg({ ...cfg, resendFrom: e.target.value })}
              />
            </div>
          </div>
        )}

        {cfg.provider === "webhook" && (
          <div className="space-y-1.5">
            <Label htmlFor="al-hook">Webhook URL</Label>
            <Input
              id="al-hook"
              value={cfg.webhookUrl}
              onChange={(e) => setCfg({ ...cfg, webhookUrl: e.target.value })}
              placeholder="https://discord.com/api/webhooks/..."
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" size="sm" onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save Alert Settings"}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={verifyAlert} disabled={verifying}>
            <Send className="mr-1.5 h-3.5 w-3.5" />
            {verifying ? "Sending..." : "Verify Alert"}
          </Button>
          {feedback && <span className="text-xs text-primary">{feedback}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
