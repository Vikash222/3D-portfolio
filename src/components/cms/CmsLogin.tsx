"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "requestOtp" | "reset";

export function CmsLogin({
  onSuccess,
  logoUrl = "/images/vikash-closeup.jpg",
  ownerName = "Vikash Kumar",
}: {
  onSuccess: () => void;
  logoUrl?: string;
  ownerName?: string;
}) {
  const [mode, setMode] = useState<Mode>("login");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setError(body.error ?? "Authentication failed");
        return;
      }
      onSuccess();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/forgot", { method: "POST" });
      const body = (await res.json()) as { maskedEmail?: string; error?: string };
      if (!res.ok) {
        setError(body.error ?? "Could not send OTP email.");
        return;
      }
      setMaskedEmail(body.maskedEmail ?? "your Gmail");
      setInfo(`6-digit OTP sent to ${body.maskedEmail ?? "your Gmail"} (valid for 10 minutes).`);
      setMode("reset");
    } catch {
      setError("Network error while requesting OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp, newPassword }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "Failed to verify OTP.");
        return;
      }
      onSuccess();
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md border-border bg-card shadow-2xl">
        <CardHeader className="space-y-2">
          {mode === "login" ? (
            <Image
              src={logoUrl}
              alt={ownerName}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full border border-primary/60 bg-black object-cover object-top"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <KeyRound className="h-5 w-5" />
            </div>
          )}
          <CardTitle className="font-heading text-2xl">
            {mode === "login" ? ownerName : "Reset Password"}
          </CardTitle>
          <CardDescription>
            {mode === "login" &&
              "THIS IS NOT FOR YOU"}
            {mode === "requestOtp" &&
              "Send a one-time 6-digit verification code via Gmail SMTP to reset your password."}
            {mode === "reset" &&
              `Enter the 6-digit OTP sent to ${maskedEmail} and choose a new password.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cms-password">Password</Label>
                <Input
                  id="cms-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Verifying..." : "Unlock"}
              </Button>
              <Button
                type="button"
                variant="link"
                className="w-full text-xs text-muted-foreground"
                onClick={() => {
                  setError("");
                  setInfo("");
                  setMode("requestOtp");
                }}
              >
                Forgot Password? Reset via Gmail OTP
              </Button>
            </form>
          )}

          {mode === "requestOtp" && (
            <div className="space-y-4">
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="button" className="w-full" onClick={() => void handleRequestOtp()} disabled={loading}>
                <Mail className="mr-2 h-4 w-4" />
                {loading ? "Sending OTP..." : "Send 6-Digit OTP to Gmail"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setError("");
                  setMode("login");
                }}
              >
                Back to Login
              </Button>
            </div>
          )}

          {mode === "reset" && (
            <form onSubmit={handleReset} className="space-y-3">
              {info && <p className="text-xs text-emerald-600 dark:text-emerald-400">{info}</p>}
              <div className="space-y-1.5">
                <Label htmlFor="cms-otp">6-Digit OTP</Label>
                <Input
                  id="cms-otp"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cms-new-pw">New Password (min 8 chars)</Label>
                <Input
                  id="cms-new-pw"
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cms-confirm-pw">Confirm New Password</Label>
                <Input
                  id="cms-confirm-pw"
                  type="password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Resetting..." : "Verify OTP & Set New Password"}
              </Button>
              <div className="flex items-center justify-between gap-2">
                <Button type="button" variant="link" size="sm" onClick={() => void handleRequestOtp()} disabled={loading}>
                  Resend OTP
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setError("");
                    setMode("login");
                  }}
                >
                  Back to Login
                </Button>
              </div>
            </form>
          )}

          <Button asChild variant="ghost" className="w-full">
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Portfolio
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
