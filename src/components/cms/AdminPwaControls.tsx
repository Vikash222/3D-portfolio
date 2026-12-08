"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Bell, BellOff, BellRing, Check, Copy, Download, Send, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replaceAll("-", "+").replaceAll("_", "/");
  const rawData = window.atob(base64);
  const output = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

export function AdminInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    const t = setTimeout(() => {
      setInstalled(standalone);
      setIsIos(ios);
    }, 0);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <Smartphone className="h-3 w-3" />
        App Mode
      </Badge>
    );
  }

  if (deferredPrompt) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={async () => {
          await deferredPrompt.prompt();
          const res = await deferredPrompt.userChoice;
          if (res.outcome === "accepted") setDeferredPrompt(null);
        }}
      >
        <Download className="mr-1.5 h-3.5 w-3.5 text-primary" />
        Install App
      </Button>
    );
  }

  if (isIos) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setIosHint((v) => !v)}>
        <Smartphone className="mr-1.5 h-3.5 w-3.5 text-primary" />
        {iosHint ? "Tap Share → Add to Home Screen" : "Install on iPhone"}
      </Button>
    );
  }

  return null;
}

export function AdminPushNotificationsCard() {
  const [supported, setSupported] = useState(true);
  const [subscribed, setSubscribed] = useState(false);
  const [deviceCount, setDeviceCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [status, setStatus] = useState("");
  const [health, setHealth] = useState<{ ok: boolean; db: string; latencyMs: number } | null>(null);
  const [copiedHealth, setCopiedHealth] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json().catch(() => null))
      .then((data: { ok?: boolean; db?: string; latencyMs?: number } | null) => {
        if (!active || !data || typeof data.ok !== "boolean") return;
        setHealth({
          ok: data.ok,
          db: data.db ?? "unknown",
          latencyMs: typeof data.latencyMs === "number" ? data.latencyMs : 0,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canPush =
      typeof window !== "undefined" &&
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window;

    if (!canPush) {
      const t = setTimeout(() => setSupported(false), 0);
      return () => clearTimeout(t);
    }

    let active = true;
    Promise.all([
      navigator.serviceWorker.register("/sw.js", { scope: "/admin" }).then((r) => r.pushManager.getSubscription()),
      fetch("/api/push", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([sub, server]) => {
        if (!active) return;
        setSubscribed(Boolean(sub));
        if (server && typeof server.deviceCount === "number") {
          setDeviceCount(server.deviceCount);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const enablePush = async () => {
    setBusy(true);
    setStatus("");
    try {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      if (ios && !standalone) {
        setStatus("On iPhone/iPad: tap Share → Add to Home Screen first, then open the installed CMS app to turn ON push notifications.");
        return;
      }

      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus("Notification permission blocked. Allow notifications in your browser/site settings and try again.");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/admin" });
      await navigator.serviceWorker.ready;

      const keyRes = await fetch("/api/push", { cache: "no-store" });
      const { publicKey } = (await keyRes.json()) as { publicKey?: string };
      if (!publicKey) {
        setStatus("Could not initialize push keys on server.");
        return;
      }

      const expectedKey = urlBase64ToUint8Array(publicKey);
      let subscription = await reg.pushManager.getSubscription();
      if (subscription?.options?.applicationServerKey) {
        const currentBytes = new Uint8Array(subscription.options.applicationServerKey);
        const matchesKey =
          currentBytes.length === expectedKey.length &&
          currentBytes.every((b, idx) => b === expectedKey[idx]);
        if (!matchesKey) {
          await subscription.unsubscribe();
          subscription = null;
        }
      }
      if (!subscription) {
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: expectedKey,
        });
      }

      const saveRes = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      const saved = (await saveRes.json()) as { ok?: boolean; deviceCount?: number };
      if (saveRes.ok && saved.ok) {
        setSubscribed(true);
        if (typeof saved.deviceCount === "number") setDeviceCount(saved.deviceCount);
        setStatus("Push notifications enabled on this device!");
      }
    } catch {
      setStatus("Could not enable push alerts in this browser. Try Chrome, Edge, or installed iOS PWA.");
    } finally {
      setBusy(false);
    }
  };

  const disablePush = async () => {
    setBusy(true);
    setStatus("");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/admin");
      const sub = await reg?.pushManager.getSubscription();
      const endpoint = sub?.endpoint;
      await sub?.unsubscribe();
      const res = await fetch(
        endpoint ? `/api/push?endpoint=${encodeURIComponent(endpoint)}` : "/api/push",
        { method: "DELETE" },
      );
      const body = (await res.json()) as { deviceCount?: number };
      setSubscribed(false);
      if (typeof body.deviceCount === "number") setDeviceCount(body.deviceCount);
      setStatus("Push alerts turned OFF for this device.");
    } finally {
      setBusy(false);
    }
  };

  const sendSamplePush = async () => {
    setPinging(true);
    setStatus("");
    try {
      const res = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ping" }),
      });
      const body = (await res.json()) as { sent?: number; total?: number; error?: string };
      setStatus(
        body.sent && body.sent > 0
          ? `Sent push notification to ${body.sent} device(s)!`
          : body.error
            ? `Push failed: ${body.error}. Turn OFF and ON alerts again on this device.`
            : "No active push subscriptions reached — turn ON notifications first.",
      );
    } finally {
      setPinging(false);
    }
  };

  const copyHealthUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/api/health`);
      setCopiedHealth(true);
      setTimeout(() => setCopiedHealth(false), 1800);
    } catch {
      setStatus("Monitor path: /api/health");
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 font-heading text-base sm:text-lg">
            <BellRing className="h-4 w-4 shrink-0 text-primary" />
            <span>Admin App &amp; Phone/Laptop Push Alerts</span>
          </CardTitle>
          <CardDescription>
            Install `/admin` on your phone or laptop for instant pop-up notifications on Inbox messages, DB failures, and site crashes.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={subscribed ? "default" : "secondary"}>
            {subscribed ? `Alerts ON · ${deviceCount} device(s)` : `Alerts OFF · ${deviceCount} saved`}
          </Badge>
          <AdminInstallButton />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!supported ? (
          <p className="text-xs text-muted-foreground">
            Web Push notifications require Chrome, Edge, or an installed Home Screen app on iPhone (iOS 16.4+).
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            {!subscribed ? (
              <Button type="button" size="sm" onClick={() => void enablePush()} disabled={busy}>
                <Bell className="mr-1.5 h-3.5 w-3.5" />
                {busy ? "Enabling..." : "Turn ON Push Alerts"}
              </Button>
            ) : (
              <>
                <Button type="button" size="sm" variant="outline" onClick={() => void sendSamplePush()} disabled={pinging}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  {pinging ? "Sending..." : "Send Sample Push"}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => void disablePush()} disabled={busy}>
                  <BellOff className="mr-1.5 h-3.5 w-3.5" />
                  Turn OFF on Device
                </Button>
              </>
            )}
          </div>
        )}
        {status && <p className="text-xs text-primary">{status}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {health && (
              <Badge variant={health.ok ? "outline" : "destructive"} className="gap-1">
                {health.ok ? (
                  <Activity className="h-3 w-3 text-emerald-500" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                <span>
                  {health.ok
                    ? `Site & DB Healthy · ${health.latencyMs}ms`
                    : "DB Connection Issue"}
                </span>
              </Badge>
            )}
            <span>Crash, DB &amp; AI failure alerts active.</span>
          </div>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void copyHealthUrl()}>
            {copiedHealth ? <Check className="mr-1 h-3 w-3 text-emerald-500" /> : <Copy className="mr-1 h-3 w-3" />}
            {copiedHealth ? "Copied Health URL" : "Copy /api/health URL"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
