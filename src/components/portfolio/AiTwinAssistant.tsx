"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Briefcase,
  CalendarClock,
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
import type { AssistantAction, AssistantReply, JdMatchResult } from "@/lib/assistant-engine";
import { JdMatchPanel, QuickCallbackCard } from "./AgentPanels";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: AssistantAction[];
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
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;
type MicPermissionState = "unknown" | "prompt" | "granted" | "denied";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : "");
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

interface Props {
  name: string;
  avatarUrl: string;
  enabled: boolean;
  waitForWelcome?: boolean;
}

const QUICK_PROMPTS = [
  "Show AI/ML projects",
  "Switch to Emerald theme",
  "Open QR card",
  "Book Quick Callback",
];

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/AI\/ML/gi, "AI and ML")
    .replace(/C\+\+/g, "C plus plus")
    .replace(/https?:\/\//gi, "")
    .replace(/\s*\|\s*/g, ", ")
    .replace(/[*_`#]/g, "")
    .trim();
}

const FAB_SIZE = 68;
const EDGE_GAP = 16;

function clampPos(x: number, y: number) {
  if (typeof window === "undefined") return { x, y };
  return {
    x: Math.max(EDGE_GAP, Math.min(window.innerWidth - FAB_SIZE - EDGE_GAP, x)),
    y: Math.max(EDGE_GAP, Math.min(window.innerHeight - FAB_SIZE - EDGE_GAP, y)),
  };
}

export function AiTwinAssistant({ name, avatarUrl, enabled, waitForWelcome = false }: Props) {
  const router = useRouter();
  const [welcomeDone, setWelcomeDone] = useState(!waitForWelcome);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"text" | "voice" | "jd">("text");
  const [showCallback, setShowCallback] = useState(false);
  const [callbackNote, setCallbackNote] = useState("");
  const [jdResult, setJdResult] = useState<JdMatchResult | null>(null);
  const [jdSummary, setJdSummary] = useState("");
  const [jdLoading, setJdLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [micPermission, setMicPermission] = useState<MicPermissionState>("unknown");
  const [requestingMic, setRequestingMic] = useState(false);
  const [listening, setListening] = useState(false);
  const [recordingClip, setRecordingClip] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [input, setInput] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `Hi! I'm ${name}'s Portfolio Agent. I can answer questions, filter projects, switch live themes, score your JD, open my QR card, or book a callback.`,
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
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechBlockedRef = useRef(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const releaseAudioStream = () => {
    if (recordTimerRef.current) {
      clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    if (!enabled || welcomeDone) return;
    const win = window as Window & { __vkWelcomeDone?: boolean };
    const markReady = () => setWelcomeDone(true);
    if (win.__vkWelcomeDone) {
      const immediate = setTimeout(markReady, 0);
      return () => clearTimeout(immediate);
    }
    window.addEventListener("portfolio:welcome-done", markReady);
    const fallback = setTimeout(markReady, 6500);
    return () => {
      window.removeEventListener("portfolio:welcome-done", markReady);
      clearTimeout(fallback);
    };
  }, [enabled, welcomeDone]);

  useEffect(() => {
    if (!enabled) return;
    const init = () =>
      setPos(clampPos(window.innerWidth - FAB_SIZE - 24, window.innerHeight - FAB_SIZE - 24));
    const timer = setTimeout(init, 0);
    const onResize = () => setPos((prev) => (prev ? clampPos(prev.x, prev.y) : prev));
    window.addEventListener("resize", onResize);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    let permStatus: PermissionStatus | null = null;
    const syncPermission = () => {
      if (permStatus) setMicPermission(permStatus.state as MicPermissionState);
    };
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((status) => {
        permStatus = status;
        setMicPermission(status.state as MicPermissionState);
        status.addEventListener("change", syncPermission);
      })
      .catch(() => {});

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      permStatus?.removeEventListener("change", syncPermission);
      recognitionRef.current?.stop();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      if (recordTimerRef.current) {
        clearTimeout(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [enabled]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (!enabled || !welcomeDone || !pos) return null;

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const speakText = (text: string) => {
    if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleanTextForSpeech(text));
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /Rishi|Google India|en-IN/i.test(`${v.name} ${v.lang}`)) ??
      voices.find((v) => /Daniel|Samantha|Google UK English Male|Natural/i.test(v.name)) ??
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utter.voice = preferred;
    utter.rate = 1.02;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const runAction = (action?: AssistantAction, allowExternal = false) => {
    if (!action) return;
    if (action.type === "scroll") {
      if (action.target === "#github") {
        window.dispatchEvent(new Event("portfolio:agent-github"));
      }
      if (action.target === "#") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.querySelector(action.target)?.scrollIntoView({ behavior: "smooth" });
      }
    } else if (action.type === "filter_projects") {
      window.dispatchEvent(
        new CustomEvent("portfolio:agent-projects", {
          detail: {
            category: action.category,
            query: action.query,
            openProjectId: action.openProjectId,
          },
        }),
      );
      document.querySelector("#projects")?.scrollIntoView({ behavior: "smooth" });
    } else if (action.type === "switch_theme") {
      window.dispatchEvent(
        new CustomEvent("portfolio:agent-theme", { detail: { presetId: action.presetId } }),
      );
    } else if (action.type === "open_panel") {
      if (action.panel === "callback") {
        setShowCallback(true);
        setMode("text");
      } else {
        setMode("jd");
      }
    } else if (action.type === "route") {
      router.push(action.target);
    } else if (action.type === "external" && allowExternal) {
      window.open(action.target, "_blank", "noopener,noreferrer");
    }
  };

  const sendAssistantRequest = async (
    payload: { message: string } | { audioBase64: string; audioMimeType: string },
    speakAfter: boolean,
    optimisticUserText?: string,
    inputMode: "text" | "voice" = "text",
  ) => {
    if (thinking) return;
    const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    if (optimisticUserText) {
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: optimisticUserText }]);
      setInput("");
    }
    setThinking(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          ...("message" in payload ? { inputMode } : {}),
          history: historyPayload,
        }),
      });
      const body = (await res.json()) as Partial<AssistantReply> & { error?: string };
      const replyText = body.reply ?? body.error ?? "Sorry, please try asking again.";
      const actionList = body.actions ?? (body.action ? [body.action] : []);
      setMessages((prev) => [
        ...prev,
        ...(!optimisticUserText
          ? [
              {
                id: `u-${Date.now()}`,
                role: "user" as const,
                text: body.transcript ? `Voice: "${body.transcript}"` : "Voice message",
              },
            ]
          : []),
        {
          id: `a-${Date.now() + 1}`,
          role: "assistant",
          text: replyText,
          actions: actionList,
        },
      ]);
      if (speakAfter) speakText(replyText);
      actionList.forEach((act) => runAction(act, false));
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: "assistant", text: "Connection interrupted. Try again in a moment." },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const analyzeJobDescription = async (jdText: string) => {
    setJdLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jdText }),
      });
      const body = (await res.json()) as Partial<AssistantReply>;
      if (body.jdMatch) setJdResult(body.jdMatch);
      if (body.reply) setJdSummary(body.reply);
    } finally {
      setJdLoading(false);
    }
  };

  const askAssistant = (rawText: string, speakAfter: boolean, inputMode: "text" | "voice" = "text") => {
    const question = rawText.trim();
    if (!question) return Promise.resolve();
    return sendAssistantRequest({ message: question }, speakAfter, question, inputMode);
  };

  const startMediaRecorder = (stream: MediaStream) => {
    if (typeof MediaRecorder === "undefined") {
      stream.getTracks().forEach((t) => t.stop());
      setVoiceStatus("Voice recording is not supported in this browser. Please type in Text Chat.");
      return;
    }
    const mimeType =
      ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    const chunks: Blob[] = [];
    streamRef.current = stream;
    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      recorderRef.current = null;
      releaseAudioStream();
      setListening(false);
      setRecordingClip(false);
      setVoiceStatus("Recording failed. Please check your microphone and try again.");
    };
    recorder.onstop = async () => {
      recorderRef.current = null;
      releaseAudioStream();
      setListening(false);
      setRecordingClip(false);
      const outMime = recorder.mimeType || mimeType || "audio/webm";
      const blob = new Blob(chunks, { type: outMime });
      if (blob.size < 400) {
        setVoiceStatus("Didn't catch any audio. Click the mic and speak clearly.");
        return;
      }
      setVoiceStatus("");
      const base64 = await blobToBase64(blob);
      if (base64) {
        await sendAssistantRequest({ audioBase64: base64, audioMimeType: outMime }, voiceEnabled);
      }
    };

    recorder.start(250);
    setRecordingClip(true);
    setListening(true);
    setVoiceStatus("Recording voice... click the mic again when done.");
    recordTimerRef.current = setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, 25000);
  };

  const startSpeechRecognition = (Ctor: SpeechCtor) => {
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    let latestTranscript = "";
    let switchedFallback = false;
    let hadError = false;

    rec.onresult = (event) => {
      const combined = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? "")
        .join(" ")
        .trim();
      latestTranscript = combined;
      setTranscript(combined);
      setVoiceStatus("");
    };
    rec.onerror = (event) => {
      const err = event?.error ?? "";
      if (err === "network" || err === "service-not-allowed" || err === "audio-capture") {
        speechBlockedRef.current = true;
        switchedFallback = true;
        setListening(false);
        navigator.mediaDevices
          ?.getUserMedia({ audio: true })
          .then((fallbackStream) => startMediaRecorder(fallbackStream))
          .catch(() => setVoiceStatus("Could not start voice recording. Try typing your message."));
        return;
      }
      hadError = true;
      setListening(false);
      if (err === "not-allowed") {
        setMicPermission("denied");
        setVoiceStatus("Mic permission blocked. Click the lock icon in your address bar -> Microphone -> Allow.");
      } else if (err === "no-speech") {
        setVoiceStatus("Didn't catch any speech. Click the mic and speak closer.");
      } else if (err !== "aborted") {
        setVoiceStatus("Mic couldn't capture speech. Click the mic to try again.");
      }
    };
    rec.onend = () => {
      if (switchedFallback) return;
      setListening(false);
      if (!hadError && latestTranscript) {
        setTranscript("");
        setVoiceStatus("");
        void askAssistant(latestTranscript, voiceEnabled, "voice");
      }
    };

    try {
      recognitionRef.current = rec;
      setTranscript("");
      setListening(true);
      setVoiceStatus("Listening... speak now, then click mic to stop.");
      rec.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      navigator.mediaDevices
        ?.getUserMedia({ audio: true })
        .then((fallbackStream) => startMediaRecorder(fallbackStream))
        .catch(() => setVoiceStatus("Could not start mic. Please click the mic button again."));
    }
  };

  const toggleVoiceListen = async () => {
    if (listening) {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      } else {
        recognitionRef.current?.stop();
      }
      setListening(false);
      return;
    }
    if (thinking || requestingMic) return;

    stopSpeaking();
    setVoiceStatus("");
    setTranscript("");

    if (!window.isSecureContext) {
      setVoiceStatus("Voice mic requires HTTPS or localhost.");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    let stream: MediaStream | null = null;
    if (navigator.mediaDevices?.getUserMedia) {
      const priorPerm = micPermission;
      setRequestingMic(true);
      if (priorPerm !== "granted") {
        setVoiceStatus("Please click Allow in the browser microphone popup...");
      }
      const startedAt = Date.now();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        setRequestingMic(false);
        const errName = err instanceof DOMException ? err.name : "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          setMicPermission("denied");
          setVoiceStatus(
            "Mic permission blocked. Click the lock/tune icon in the browser bar -> Microphone -> Allow, then click mic again.",
          );
        } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          setVoiceStatus("No microphone found on this device.");
        } else {
          setVoiceStatus("Could not access microphone. Check your browser/system mic settings.");
        }
        return;
      }
      setRequestingMic(false);
      const promptedUser =
        priorPerm === "prompt" || priorPerm === "denied" || (priorPerm === "unknown" && Date.now() - startedAt > 250);
      setMicPermission("granted");

      if (promptedUser) {
        stream.getTracks().forEach((t) => t.stop());
        setVoiceStatus("Mic permission allowed! Now click the mic button to speak.");
        return;
      }
    } else if (!Ctor) {
      setVoiceStatus("Voice mic is not supported in this browser. Please type in Text Chat.");
      return;
    }

    if (Ctor && !speechBlockedRef.current) {
      stream?.getTracks().forEach((t) => t.stop());
      startSpeechRecognition(Ctor);
      return;
    }

    if (stream) {
      startMediaRecorder(stream);
      return;
    }

    setVoiceStatus("Voice mic is unavailable in this browser.");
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

  const voiceBtnLabel = requestingMic
    ? "Allow in Popup..."
    : listening
      ? recordingClip
        ? "Stop & Send"
        : "Stop Listening"
      : micPermission === "prompt" || micPermission === "denied"
        ? "Allow Mic Access"
        : "Tap to Speak";
  const openLeft = typeof window !== "undefined" && pos.x > window.innerWidth / 2;
  const openUp = typeof window !== "undefined" && pos.y > window.innerHeight / 2;
  const statusLabel = listening ? "Listening..." : speaking ? "Speaking..." : thinking ? "Thinking..." : "Portfolio Agent Online";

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
            <Tabs value={mode} onValueChange={(v) => setMode(v as "text" | "voice" | "jd")}>
              <TabsList className="grid w-full grid-cols-3 bg-background/70">
                <TabsTrigger value="text" className="gap-1 text-xs">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="voice" className="gap-1 text-xs">
                  <Mic className="h-3.5 w-3.5" />
                  Voice
                </TabsTrigger>
                <TabsTrigger value="jd" className="gap-1 text-xs">
                  <Briefcase className="h-3.5 w-3.5" />
                  JD Fit
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {mode === "jd" ? (
            <div className="max-h-96 overflow-y-auto">
              <JdMatchPanel
                loading={jdLoading}
                result={jdResult}
                summaryText={jdSummary}
                onAnalyze={(jdText) => void analyzeJobDescription(jdText)}
                onInspectProject={(projectId) =>
                  runAction({ type: "filter_projects", openProjectId: projectId, label: "Inspect" })
                }
                onBookCallback={(roleSummary) => {
                  setCallbackNote(roleSummary);
                  setShowCallback(true);
                  setMode("text");
                }}
              />
            </div>
          ) : mode === "voice" ? (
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
                  voiceStatus ||
                  messages[messages.length - 1]?.text ||
                  "Click the mic to allow access, then tap to speak."}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="lg"
                  disabled={thinking || requestingMic}
                  variant={listening ? "destructive" : "default"}
                  onClick={() => void toggleVoiceListen()}
                  className="rounded-full px-6"
                >
                  {listening ? <MicOff className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
                  {voiceBtnLabel}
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
                    {m.actions && m.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {m.actions.map((act, idx) => (
                          <Button
                            key={`${m.id}-${idx}`}
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => runAction(act, true)}
                            className="text-[11px]"
                          >
                            {act.label}
                            <ArrowUpRight className="ml-1 h-3 w-3" />
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {showCallback && (
                  <QuickCallbackCard
                    recipientName={name}
                    initialNote={callbackNote}
                    onClose={() => {
                      setShowCallback(false);
                      setCallbackNote("");
                    }}
                  />
                )}
                {thinking && (
                  <div className="flex items-start">
                    <div className="flex items-center gap-1 rounded-2xl border border-border bg-background/80 px-3.5 py-2.5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:0ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-3 py-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      if (prompt === "Book Quick Callback") {
                        setShowCallback((v) => !v);
                      } else {
                        void askAssistant(prompt, voiceEnabled);
                      }
                    }}
                    className="h-6 text-[10px] hover:text-primary"
                  >
                    {prompt === "Book Quick Callback" && <CalendarClock className="mr-1 h-3 w-3 text-primary" />}
                    {prompt}
                  </Button>
                ))}
              </div>

              {(listening || transcript || voiceStatus) && (
                <div className="flex items-center justify-between gap-2 border-t border-border bg-primary/5 px-3 py-1.5 text-[11px] leading-snug text-muted-foreground">
                  <span>{transcript || voiceStatus || (listening ? "Listening..." : "")}</span>
                  {!listening && voiceStatus && (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      onClick={() => setVoiceStatus("")}
                      aria-label="Dismiss mic notice"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              )}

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
                  disabled={thinking || requestingMic}
                  variant={listening ? "destructive" : "outline"}
                  onClick={() => void toggleVoiceListen()}
                  title={voiceBtnLabel}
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
