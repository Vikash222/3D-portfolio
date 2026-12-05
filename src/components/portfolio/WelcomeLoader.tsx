"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface GreetingSlide {
  num: string;
  language: string;
  title: string;
  subtitle: string;
}

const GREETINGS: GreetingSlide[] = [
  {
    num: "01",
    language: "English",
    title: "Welcome",
    subtitle: "Hello & welcome to our digital space",
  },
  {
    num: "02",
    language: "Hindi • हिन्दी",
    title: "नमस्ते • स्वागत है",
    subtitle: "आपका हार्दिक स्वागत है",
  },
  {
    num: "03",
    language: "Punjabi • ਪੰਜਾਬੀ",
    title: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ",
    subtitle: "ਜੀ ਆਇਆਂ ਨੂੰ • ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ",
  },
  {
    num: "04",
    language: "Bengali • বাংলা",
    title: "নমস্কার • স্বাগতম",
    subtitle: "আমাদের জগতে আপনাকে স্বাগত জানাই",
  },
  {
    num: "05",
    language: "Marathi • मराठी",
    title: "नमस्कार • स्वागत आहे",
    subtitle: "तुमचे मनःपूर्वक स्वागत आहे",
  },
  {
    num: "06",
    language: "Gujarati • ગુજરાતી",
    title: "નમસ્તે • સ્વાગત છે",
    subtitle: "અમારી ડિજિટલ દુનિયામાં આપનું હાર્દિક સ્વાગત છે",
  },
];

const STEP_MS = 850;

export function WelcomeLoader({
  brandName,
  enabled,
}: {
  brandName: string;
  enabled: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(!enabled);

  useEffect(() => {
    if (!enabled || done) return;
    if (index < GREETINGS.length - 1) {
      const timer = setTimeout(() => setIndex((i) => i + 1), STEP_MS);
      return () => clearTimeout(timer);
    }
    const exitTimer = setTimeout(() => setExiting(true), STEP_MS);
    const hideTimer = setTimeout(() => setDone(true), STEP_MS + 450);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [index, enabled, done]);

  if (done) return null;
  const current = GREETINGS[index];

  const handleSkip = () => {
    setExiting(true);
    setTimeout(() => setDone(true), 300);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-background bg-architectural-grid p-6 text-foreground transition-all duration-500 sm:p-10 ${
        exiting ? "pointer-events-none -translate-y-4 opacity-0" : "opacity-100"
      }`}
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between">
        <div className="flex items-center gap-2.5 font-mono text-xs tracking-widest uppercase text-muted-foreground">
          <span className="inline-block h-2 w-2 rounded-full bg-primary" />
          {brandName}
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={handleSkip} className="text-xs">
          Skip Intro
          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </div>

      <div key={current.num} className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center animate-greeting-rise">
        <Badge
          variant="outline"
          className="mb-6 gap-2 border-primary/40 bg-primary/10 px-4 py-1.5 font-mono text-xs text-primary"
        >
          <span className="font-bold">{current.num}</span>
          <span>/</span>
          <span>{current.language}</span>
        </Badge>
        <h2 className="font-heading text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
          {current.title}
        </h2>
        <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-xl">
          {current.subtitle}
        </p>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-xl space-y-3">
        <div className="grid grid-cols-6 gap-2">
          {GREETINGS.map((item, i) => (
            <Button
              key={item.num}
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setIndex(i)}
              className="h-auto w-full flex-col gap-1.5 px-0 py-1 hover:bg-transparent"
              aria-label={item.language}
            >
              <span
                className={`h-1 w-full rounded-full transition-all duration-300 ${
                  i <= index ? "bg-primary" : "bg-border"
                }`}
              />
              <span
                className={`font-mono text-[10px] transition-colors ${
                  i === index ? "font-semibold text-primary" : "text-muted-foreground"
                }`}
              >
                {item.num}
              </span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
