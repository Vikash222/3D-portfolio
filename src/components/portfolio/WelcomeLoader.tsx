"use client";

import { useEffect, useState } from "react";

const TITLES = [
  "नमस्ते • स्वागत है",
  "Welcome",
  "ਸਤ ਸ੍ਰੀ ਅਕਾਲ",
  "নমস্কার • স্বাগতম",
  "नमस्कार • स्वागत आहे",
  "નમસ્તે • સ્વાગત છે",
];

const STEP_MS = 800;

export function WelcomeLoader({
  enabled = true,
  loop = false,
}: {
  enabled?: boolean;
  loop?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(!enabled);

  useEffect(() => {
    if (!enabled || done) return;
    if (
      typeof navigator !== "undefined" &&
      /bot|crawler|spider|googlebot|bingbot|lighthouse/i.test(navigator.userAgent)
    ) {
      const botTimer = setTimeout(() => setDone(true), 0);
      return () => clearTimeout(botTimer);
    }
    if (loop) {
      const interval = setInterval(
        () => setIndex((i) => (i + 1) % TITLES.length),
        STEP_MS,
      );
      return () => clearInterval(interval);
    }
    if (index < TITLES.length - 1) {
      const timer = setTimeout(() => setIndex((i) => i + 1), STEP_MS);
      return () => clearTimeout(timer);
    }
    const exitTimer = setTimeout(() => setExiting(true), STEP_MS);
    const hideTimer = setTimeout(() => setDone(true), STEP_MS + 450);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [index, enabled, loop, done]);

  useEffect(() => {
    if (loop) return;
    const win = window as Window & { __vkWelcomeDone?: boolean };
    if (done) {
      win.__vkWelcomeDone = true;
      window.dispatchEvent(new Event("portfolio:welcome-done"));
    } else if (enabled) {
      win.__vkWelcomeDone = false;
    }
  }, [done, enabled, loop]);

  if (done) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-background p-6 text-foreground transition-all duration-500 ${exiting ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
    >
      <div
        className="pointer-events-none absolute h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }}
      />
      <h2
        key={index}
        className="relative z-10 text-center font-heading text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl animate-greeting-rise"
      >
        {TITLES[index]}
      </h2>
    </div>
  );
}