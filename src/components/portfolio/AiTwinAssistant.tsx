"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  GripHorizontal,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AssistantAction, AssistantReply } from "@/lib/assistant-engine";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  action?: AssistantAction;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

interface Props {
  name: string;
  avatarUrl: string;
  enabled: boolean;
}

const QUICK_PROMPTS = [
  "Tell me about Hostel Kavach",
  "What is your tech stack?",
  "Are you open for internships?",
  "Open resume",
];

const FAB_SIZE = 68;
const EDGE_GAP = 16;

function clampPos(x: number, y: number) {
  if (typeof window === "undefined") return { x, y };
  return {
    x: Math.max(EDGE_GAP, Math.min(window.innerWidth - FAB_SIZE - EDGE_GAP, x)),
    y: Math.max(EDGE_GAP, Math.min(window.innerHeight - FAB_SIZE - EDGE_GAP, y)),
  };
}

export function AiTwinAssistant({ name, avatarUrl, enabled }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"text" | "voice">("text");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [input, setInput] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `Hi! I'm ${name}'s AI twin. Ask me anything by text or voice — or say "open projects" or "open resume".`,
    },
  ]);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const init = () =>
      setPos(clampPos(window.innerWidth - FAB_SIZE - 24, window.innerHeight - FAB_SIZE - 24));
    const timer = setTimeout(init, 0);
    const onResize = () => setPos((prev) => (prev ? clampPos(prev.x, prev.y) : prev));
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [enabled]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (!enabled || !pos) return null;

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const speakText = (text: string) => {
    if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith("en-IN")) ??
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utter.voice = preferred;
    utter.rate = 1.02;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const runAction = (action?: AssistantAction) => {
    if (!action) return;
    if (action.type === "scroll") {
      if (action.target === "#") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.querySelector(action.target)?.scrollIntoView({ behavior: "smooth" });
      }
    } else if (action.type === "route") {
      router.push(action.target);
    } else if (action.type === "external") {
      window.open(action.target, "_blank", "noopener,noreferrer");
    }
  };

  const askAssistant = async (rawText: string, speakAfter: boolean) => {
    const question = rawText.trim();
    if (!question || thinking) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: question }]);
    setInput("");
    setThinking(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question }),
      });
      const body = (await res.json()) as Partial<AssistantReply> & { error?: string };
      const replyText = body.reply ?? body.error ?? "Sorry, please try asking again.";
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: replyText, action: body.action },
      ]);
      if (speakAfter) speakText(replyText);
      if (body.action && body.action.type !== "external") {
        runAction(body.action);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: "assistant", text: "Connection interrupted. Try again in a moment." },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const toggleVoiceListen = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopSpeaking();
    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setMessages((prev) => [
        ...prev,
        {
          id: `v-${Date.now()}`,
          role: "assistant",
          text: "Voice recognition is not supported in this browser. Please use Chrome/Edge or switch to Text mode.",
        },
      ]);
      return;
    }

    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    let latestFinal = "";

    rec.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        combined += res[0].transcript;
        if (res.isFinal) latestFinal = combined.trim();
      }
      setTranscript(combined.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      if (latestFinal) {
        setTranscript("");
        void askAssistant(latestFinal, true);
      }
    };

    recognitionRef.current = rec;
    setTranscript("");
    setListening(true);
    rec.start();
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;
    setPos(clampPos(dragRef.current.originX + dx, dragRef.current.originY + dy));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) setOpen((v) => !v);
  };

  const openLeft = typeof window !== "undefined" && pos.x > window.innerWidth / 2;
  const openUp = typeof window !== "undefined" && pos.y > window.innerHeight / 2;
  const statusLabel = listening ? "Listening..." : speaking ? "Speaking..." : thinking ? "Thinking..." : "AI Twin Online";

  return (
    <div className="fixed z-50 select-none" style={{ left: pos.x, top: pos.y }}>
      {open && (
        <Card
          className={`absolute w-[350px] max-w-[calc(100vw-2rem)] overflow-hidden border-primary/35 bg-card/95 shadow-2xl backdrop-blur-2xl ${
            openLeft ? "right-0" : "left-0"
          } ${openUp ? "bottom-[82px]" : "top-[82px]"}`}
        >
          <div className="flex items-center justify-between border-b border-border bg-background/60 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-primary/60 bg-black">
                <Image
                  src={avatarUrl}
                  alt={name}
                  width={36}
                  height={36}
                  className={`h-full w-full object-cover object-top ${speaking ? "animate-ai-speak" : ""}`}
                />
              </div>
              <div>
                <p className="font-heading text-sm font-bold leading-none">{name} AI</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-[10px] text-primary">
                  <span className={`inline-block h-1.5 w-1.5 rounded-full ${listening ? "bg-rose-400 animate-ping" : "bg-emerald-400"}`} />
                  {statusLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                onClick={() => {
                  if (speaking) stopSpeaking();
                  setVoiceEnabled((v) => !v);
                }}
                title={voiceEnabled ? "Mute voice replies" : "Enable voice replies"}
              >
                {voiceEnabled ? <Volume2 className="h-3.5 w-3.5 text-primary" /> : <VolumeX className="h-3.5 w-3.5" />}
              </Button>
              <Button type="button" size="icon-xs" variant="ghost" onClick={() => setOpen(false)}>
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="border-b border-border px-3 py-2">
            <Tabs value={mode} onValueChange={(v) => setMode(v as "text" | "voice")}>
              <TabsList className="grid w-full grid-cols-2 bg-background/70">
                <TabsTrigger value="text" className="gap-1.5 text-xs">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Text Chat
                </TabsTrigger>
                <TabsTrigger value="voice" className="gap-1.5 text-xs">
                  <Mic className="h-3.5 w-3.5" />
                  Voice Control
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {mode === "voice" ? (
            <div className="flex flex-col items-center gap-4 px-4 py-6 text-center">
              <div className="relative flex h-28 w-28 items-center justify-center">
                {(listening || speaking) && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-primary/25" />
                )}
                <div
                  className={`relative h-24 w-24 overflow-hidden rounded-full border-2 border-primary bg-black shadow-lg ${
                    speaking ? "animate-ai-speak" : "animate-ai-float"
                  }`}
                >
                  <Image
                    src={avatarUrl}
                    alt={`${name} animated avatar`}
                    width={96}
                    height={96}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>

              {(speaking || listening) && (
                <div className="flex h-6 items-center gap-1">
                  {[0, 1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className="h-5 w-1 rounded-full bg-primary animate-ai-bar"
                      style={{ animationDelay: `${bar * 90}ms` }}
                    />
                  ))}
                </div>
              )}

              <p className="min-h-[2.5rem] text-xs leading-relaxed text-muted-foreground">
                {transcript ||
                  messages[messages.length - 1]?.text ||
                  "Tap the mic and ask about projects, skills, or say 'open resume'."}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="lg"
                  variant={listening ? "destructive" : "default"}
                  onClick={toggleVoiceListen}
                  className="rounded-full px-6"
                >
                  {listening ? <MicOff className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
                  {listening ? "Stop Listening" : "Tap to Speak"}
                </Button>
                {speaking && (
                  <Button type="button" variant="outline" size="sm" onClick={stopSpeaking}>
                    Stop Voice
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="max-h-64 space-y-2.5 overflow-y-auto p-3 text-xs">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col gap-1.5 ${m.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 leading-relaxed ${
                        m.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-background/80 text-foreground"
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.action && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => runAction(m.action)}
                        className="text-[11px]"
                      >
                        {m.action.label}
                        <ArrowUpRight className="ml-1 h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              <div className="flex flex-wrap gap-1.5 border-t border-border px-3 py-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => void askAssistant(prompt, voiceEnabled)}
                    className="h-6 text-[10px] hover:text-primary"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>

              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  void askAssistant(input, voiceEnabled);
                }}
                className="flex items-center gap-1.5 border-t border-border bg-background/50 p-2.5"
              >
                <Button
                  type="button"
                  size="icon-sm"
                  variant={listening ? "destructive" : "outline"}
                  onClick={toggleVoiceListen}
                  title="Voice input"
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </Button>
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything as Vikash..."
                  className="h-8 text-xs"
                />
                <Button type="submit" size="icon-sm" disabled={thinking || !input.trim()}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </>
          )}
        </Card>
      )}

      <Button
        type="button"
        variant="ghost"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        aria-label="Open draggable Vikash AI assistant"
        className={`group relative h-[68px] w-[68px] touch-none rounded-full p-0 shadow-2xl hover:bg-transparent ${
          speaking ? "animate-ai-speak" : "animate-ai-float"
        }`}
      >
        {(listening || speaking) && (
          <span className="pointer-events-none absolute -inset-1.5 animate-ping rounded-full bg-primary/35" />
        )}
        <span
          className={`pointer-events-none absolute -inset-1 rounded-full border border-dashed border-primary/60 ${
            thinking ? "animate-spin" : ""
          }`}
        />
        <span className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-primary bg-black shadow-xl">
          <Image
            src={avatarUrl}
            alt={`${name} AI face`}
            width={64}
            height={64}
            draggable={false}
            className="pointer-events-none h-full w-full object-cover object-top"
          />
        </span>
        <span className="pointer-events-none absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-primary text-primary-foreground shadow">
          {listening ? (
            <Mic className="h-3 w-3 animate-pulse" />
          ) : (
            <Sparkles className="h-3 w-3" />
          )}
        </span>
        <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full border border-border bg-background/90 px-1.5 py-0.5 opacity-0 shadow transition-opacity group-hover:opacity-100">
          <GripHorizontal className="h-2.5 w-2.5 text-primary" />
        </span>
      </Button>
    </div>
  );
}
