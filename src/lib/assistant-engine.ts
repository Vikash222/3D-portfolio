import type { PortfolioData } from "./portfolio-schema";
import { reportSystemAlert } from "./system-alerts";
import type { ThemePresetId } from "./themes";
import { normalizeExternalUrl } from "./url";

export type AssistantAction =
  | { type: "scroll"; target: string; label: string }
  | { type: "filter_projects"; category?: string; query?: string; openProjectId?: string; label: string }
  | { type: "switch_theme"; presetId: ThemePresetId; label: string }
  | { type: "open_panel"; panel: "jd_match" | "callback"; label: string }
  | { type: "route"; target: "/resume" | "/card"; label: string }
  | { type: "external"; target: string; label: string };

export interface AssistantHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface JdMatchResult {
  score: number;
  verdict: string;
  matchedSkills: string[];
  gaps: string[];
  recommendedProjects: Array<{ id: string; title: string }>;
}

export interface AssistantReply {
  reply: string;
  transcript?: string;
  action?: AssistantAction;
  actions?: AssistantAction[];
  jdMatch?: JdMatchResult;
  engine: "gemini" | "portfolio-ai";
}

const VALID_SCROLL_TARGETS = new Set(["#", "#projects", "#skills", "#github", "#about", "#contact"]);
const VALID_THEMES = new Set<ThemePresetId>([
  "obsidian-gold",
  "royal-amber",
  "emerald-platinum",
  "ivory-bronze",
  "white-black",
]);

function isHinglish(q: string): boolean {
  return /\b(kya|kaun|kon|kaise|kaha|kahan|batao|bata|dikhao|dikha|bhai|kar|karte|karo|padh|padhai|naam|tum|aap|mera|meri|mere|kitne|kaam|chahiye|hai|ho|hun|hoon|haan|nahi|khol|kholo|laga)\b/i.test(
    q,
  );
}

function findMatchingProject(q: string, data: PortfolioData) {
  return data.projects.find((p) => {
    const titleWords = p.title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);
    return p.title.toLowerCase().includes(q) || titleWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(q));
  });
}

function detectThemeAction(q: string): AssistantAction | null {
  if (!/\b(theme|color|colour|mode|dark|light|emerald|amber|gold|ivory|white|black|monochrome)\b/i.test(q)) {
    return null;
  }
  if (/\b(white|monochrome|white-black)\b/i.test(q)) {
    return { type: "switch_theme", presetId: "white-black", label: "Switch to White & Black" };
  }
  if (/\b(ivory|light|bronze)\b/i.test(q)) {
    return { type: "switch_theme", presetId: "ivory-bronze", label: "Switch to Ivory Bronze" };
  }
  if (/\b(emerald|green|mint|platinum)\b/i.test(q)) {
    return { type: "switch_theme", presetId: "emerald-platinum", label: "Switch to Emerald" };
  }
  if (/\b(royal|blue|navy|amber)\b/i.test(q)) {
    return { type: "switch_theme", presetId: "royal-amber", label: "Switch to Royal Amber" };
  }
  if (/\b(obsidian|gold|black|dark)\b/i.test(q)) {
    return { type: "switch_theme", presetId: "obsidian-gold", label: "Switch to Obsidian Gold" };
  }
  return null;
}

function detectPortfolioActions(q: string, data: PortfolioData): AssistantAction[] {
  const themeAction = detectThemeAction(q);
  if (themeAction) return [themeAction];

  if (/\b(card|qr|visiting|vcard|contact card)\b/i.test(q)) {
    return [{ type: "route", target: "/card", label: "Open QR Visiting Card" }];
  }
  if (/\b(resume|cv|printable)\b/i.test(q)) {
    return [{ type: "route", target: "/resume", label: "Open Synced Resume" }];
  }
  if (/\b(jd|job description|fit|match|recruiter|shortlist|eligibility)\b/i.test(q)) {
    return [{ type: "open_panel", panel: "jd_match", label: "Open JD Matcher" }];
  }
  if (/\b(call|callback|schedule|book|interview|hire|hiring|meeting)\b/i.test(q)) {
    return [{ type: "open_panel", panel: "callback", label: "Book Quick Callback" }];
  }
  if (/\b(contribution|heatmap|stars|github stats|telemetry|activity)\b/i.test(q)) {
    return [{ type: "scroll", target: "#github", label: "View Live GitHub Stats" }];
  }

  const isAllProjects = /\b(all projects|saare project|show projects|projects dikhao|reset filter)\b/i.test(q);
  if (isAllProjects) {
    return [
      { type: "scroll", target: "#projects", label: "View Projects" },
      { type: "filter_projects", category: "All", query: "", label: "Show All Projects" },
    ];
  }

  if (/\b(projects?|apps?|builds?)\b/i.test(q) && /\b(ai|ml|machine learning|cv|vision)\b/i.test(q)) {
    const aiCat = data.projects.find((p) => /ai/i.test(p.category))?.category ?? "AI / ML";
    return [
      { type: "scroll", target: "#projects", label: "View Projects" },
      { type: "filter_projects", category: aiCat, query: "", label: `Filter ${aiCat}` },
    ];
  }
  if (/\b(projects?|apps?|builds?)\b/i.test(q) && /\b(mobile|flutter|android|app)\b/i.test(q)) {
    const mobCat = data.projects.find((p) => /mobile/i.test(p.category))?.category ?? "Mobile & Full-Stack";
    return [
      { type: "scroll", target: "#projects", label: "View Projects" },
      { type: "filter_projects", category: mobCat, query: "", label: `Filter ${mobCat}` },
    ];
  }

  const matchedProject = findMatchingProject(q, data);
  if (matchedProject && /\b(open|show|detail|dikha|dikhao|khol|kholo|dekh|see|view)\b/i.test(q)) {
    return [
      { type: "scroll", target: "#projects", label: "View Projects" },
      { type: "filter_projects", category: "All", openProjectId: matchedProject.id, label: `Open ${matchedProject.title}` },
    ];
  }

  if (/\b(github|repo|code)\b/i.test(q) && data.profile.github) {
    return [{ type: "external", target: normalizeExternalUrl(data.profile.github), label: "Open GitHub" }];
  }
  if (/\blinkedin\b/i.test(q) && data.profile.linkedin) {
    return [{ type: "external", target: normalizeExternalUrl(data.profile.linkedin), label: "Open LinkedIn" }];
  }
  if (/\b(projects?|work|apps?|builds?|portfolio)\b/i.test(q) && /\b(open|show|go|scroll|see|view|dikha|dikhao|khol|kholo)\b/i.test(q)) {
    return [{ type: "scroll", target: "#projects", label: "View Projects" }];
  }
  if (/\b(skills?|stack|tech)\b/i.test(q) && /\b(open|show|go|scroll|see|view|dikha|dikhao|khol|kholo)\b/i.test(q)) {
    return [{ type: "scroll", target: "#skills", label: "View Skills" }];
  }
  if (/\b(contact|email|mail|message|reach)\b/i.test(q) && /\b(open|show|go|scroll|send|dikha|dikhao|khol|kholo)\b/i.test(q)) {
    return [{ type: "scroll", target: "#contact", label: "Go to Contact" }];
  }
  if (/\b(about|education|college|achievements?|awards?|experience)\b/i.test(q) && /\b(open|show|go|scroll|dikha|dikhao)\b/i.test(q)) {
    return [{ type: "scroll", target: "#about", label: "View Experience" }];
  }
  if (/\b(top|home|up|upar)\b/i.test(q) && /\b(scroll|go|back|jao)\b/i.test(q)) {
    return [{ type: "scroll", target: "#", label: "Back to Top" }];
  }
  return [];
}

function sanitizeAgentActions(raw: unknown, data: PortfolioData): AssistantAction[] {
  if (!Array.isArray(raw)) return [];
  const allowedExternals = new Set(
    [
      data.profile.github,
      data.profile.linkedin,
      data.profile.website,
      ...data.projects.flatMap((p) => [p.liveUrl, p.repoUrl]),
    ]
      .filter(Boolean)
      .map((u) => normalizeExternalUrl(u)),
  );
  const categories = new Set(["All", ...data.projects.map((p) => p.category)]);
  const projectIds = new Set(data.projects.map((p) => p.id));

  const valid: AssistantAction[] = [];
  for (const item of raw.slice(0, 3)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const type = typeof obj.type === "string" ? obj.type : "";
    const label = typeof obj.label === "string" ? obj.label.slice(0, 48) : "Open";

    if (type === "scroll" && typeof obj.target === "string" && VALID_SCROLL_TARGETS.has(obj.target)) {
      valid.push({ type: "scroll", target: obj.target, label });
    } else if (type === "route" && (obj.target === "/resume" || obj.target === "/card")) {
      valid.push({ type: "route", target: obj.target, label });
    } else if (type === "open_panel" && (obj.panel === "jd_match" || obj.panel === "callback")) {
      valid.push({ type: "open_panel", panel: obj.panel, label });
    } else if (
      type === "switch_theme" &&
      typeof obj.presetId === "string" &&
      VALID_THEMES.has(obj.presetId as ThemePresetId)
    ) {
      valid.push({ type: "switch_theme", presetId: obj.presetId as ThemePresetId, label });
    } else if (type === "filter_projects") {
      const cat = typeof obj.category === "string" && categories.has(obj.category) ? obj.category : undefined;
      const query = typeof obj.query === "string" ? obj.query.slice(0, 60) : undefined;
      const openProjectId =
        typeof obj.openProjectId === "string" && projectIds.has(obj.openProjectId) ? obj.openProjectId : undefined;
      valid.push({ type: "filter_projects", ...(cat ? { category: cat } : {}), ...(query !== undefined ? { query } : {}), ...(openProjectId ? { openProjectId } : {}), label });
    } else if (type === "external" && typeof obj.target === "string") {
      const normalized = normalizeExternalUrl(obj.target);
      if (normalized && allowedExternals.has(normalized)) {
        valid.push({ type: "external", target: normalized, label });
      }
    }
  }
  return valid;
}

function finalizeReply(
  reply: string,
  actions: AssistantAction[],
  engine: "gemini" | "portfolio-ai",
  extra?: Partial<AssistantReply>,
): AssistantReply {
  return {
    reply,
    ...(actions[0] ? { action: actions[0] } : {}),
    ...(actions.length > 0 ? { actions } : {}),
    ...extra,
    engine,
  };
}

export function generateGroundedReply(question: string, data: PortfolioData): AssistantReply {
  const q = question.trim().toLowerCase();
  const hindi = isHinglish(q);
  const { profile, projects, skills, education, achievements, referrals } = data;
  const actions = detectPortfolioActions(q, data);

  const themeAction = actions.find((a) => a.type === "switch_theme");
  if (themeAction && themeAction.type === "switch_theme") {
    return finalizeReply(
      hindi ? `Lo, maine portfolio theme live switch kar diya hai!` : `Done — switched the live portfolio theme preview for you!`,
      actions,
      "portfolio-ai",
    );
  }

  if (actions.some((a) => a.type === "filter_projects")) {
    return finalizeReply(
      hindi ? `Bilkul, maine Projects section me aapke liye yeh view open kar diya hai!` : `Done — I filtered and updated the Projects section for you!`,
      actions,
      "portfolio-ai",
    );
  }

  const matchedProject = findMatchingProject(q, data);
  if (matchedProject && !/\b(all projects|how many project|your projects|saare project)\b/i.test(q)) {
    const link = matchedProject.liveUrl || matchedProject.repoUrl;
    const reply = hindi
      ? `Haan, ${matchedProject.title} mera ${matchedProject.category} project hai jise maine ${matchedProject.techStack.join(", ")} se banaya hai. ${matchedProject.summary}`
      : `Yeah, ${matchedProject.title} is one of my favorite ${matchedProject.category} builds using ${matchedProject.techStack.join(", ")}. ${matchedProject.summary}`;
    const fallbackActions: AssistantAction[] = link
      ? [{ type: "external", target: normalizeExternalUrl(link), label: `Open ${matchedProject.title}` }]
      : [
          { type: "scroll", target: "#projects", label: "See Projects" },
          { type: "filter_projects", openProjectId: matchedProject.id, label: `Inspect ${matchedProject.title}` },
        ];
    return finalizeReply(reply, actions.length > 0 ? actions : fallbackActions, "portfolio-ai");
  }

  if (/\b(kaise ho|kya haal|how are you|how r u|how's it going|what's up|wassup|sab badhiya|theek ho)\b/i.test(q)) {
    return finalizeReply(
      hindi
        ? `Main ekdam badhiya hoon! Aap batao, aap kaise ho aur mere portfolio me kya dekhna chahoge?`
        : `I'm doing great, thanks for asking! How are you doing, and what would you like to check out in my portfolio?`,
      actions,
      "portfolio-ai",
    );
  }

  if (/\b(thanks|thank you|shukriya|dhanyawad|thx)\b/i.test(q)) {
    return finalizeReply(
      hindi
        ? `Are welcome! Kuch aur jaanna ho projects ya contact ke baare me toh zaroor poochhna.`
        : `Anytime! Let me know if you want to explore any projects or get in touch.`,
      actions,
      "portfolio-ai",
    );
  }

  if (/^(hi|hello|hey|namaste|hii+|hola|yo)\b/i.test(q) || /\b(who are you|about you|introduce|kaun ho|kon ho|kya karte)\b/i.test(q)) {
    const reply = hindi
      ? `Hey! Main ${profile.name} hoon — ${profile.location} se Full-Stack Web, Flutter aur AI/ML developer. Aap mujhse projects filter karwa sakte hain, theme switch kar sakte hain, ya JD match check kar sakte hain!`
      : `Hey! I'm ${profile.name}'s portfolio agent. I can showcase projects, filter categories, preview live themes, match your Job Description, or book a quick callback for you!`;
    return finalizeReply(reply, actions, "portfolio-ai");
  }

  if (/\b(hire|hiring|intern|internships?|jobs?|roles?|available|opportunity|opportunities|work with|kaam|call|callback|schedule|interview)\b/i.test(q)) {
    const reply = hindi
      ? `${profile.isAvailable ? `Haan bilkul! ${profile.availabilityText}. ` : ""}Neeche Quick Callback form bhar dein — seedha mere Inbox aur email par aa jayega.`
      : `${profile.isAvailable ? `Yes, I'm actively looking! ${profile.availabilityText}. ` : ""}Use the quick callback card right below to drop your details and I'll reach right back out.`;
    return finalizeReply(
      reply,
      actions.length > 0 ? actions : [{ type: "open_panel", panel: "callback", label: "Quick Callback" }],
      "portfolio-ai",
    );
  }

  if (/\b(card|qr|visiting)\b/i.test(q)) {
    return finalizeReply(
      hindi ? `Zaroor! Mera Digital QR Visiting Card yahin open kar raha hoon.` : `Opening my scannable QR digital visiting card now!`,
      [{ type: "route", target: "/card", label: "Open QR Card" }],
      "portfolio-ai",
    );
  }

  if (/\b(contact|email|mail|phone|reach|message|connect|linkedin|github)\b/i.test(q)) {
    const reply = hindi
      ? `Aap mujhe seedha ${profile.email} par mail kar sakte hain ya yahin Contact section se direct message bhej sakte hain.`
      : `You can reach me directly at ${profile.email}, view my GitHub, or book a quick callback right here.`;
    return finalizeReply(
      reply,
      actions.length > 0 ? actions : [{ type: "scroll", target: "#contact", label: "Open Contact Form" }],
      "portfolio-ai",
    );
  }

  if (/\b(resume|cv|pdf)\b/i.test(q)) {
    return finalizeReply(
      hindi ? `Bilkul, aap mera live resume yahan dekh aur PDF me save kar sakte hain.` : `Sure! Opening my live synced resume now.`,
      [{ type: "route", target: "/resume", label: "Open Resume" }],
      "portfolio-ai",
    );
  }

  if (/\b(skills?|stack|languages?|frameworks?|tech|python|flutter|react|next|ai|ml|databases?)\b/i.test(q)) {
    const top = skills.map((g) => g.items.slice(0, 3).join(", ")).join(", ");
    return finalizeReply(
      hindi
        ? `Main mostly ${top} par kaam karta hoon — frontend, mobile apps (Flutter), backend databases aur Computer Vision/AI sab handle kar leta hoon.`
        : `I mainly build with ${top} — covering full-stack web, Flutter mobile apps, cloud databases, and applied AI.`,
      actions.length > 0 ? actions : [{ type: "scroll", target: "#skills", label: "Explore Skills" }],
      "portfolio-ai",
    );
  }

  if (/\b(projects?|built|apps?|work|portfolio|hostel|survil|snackistan|cricket|arogya|ivr)\b/i.test(q)) {
    const featured = projects.filter((p) => p.featured).map((p) => p.title);
    const list = (featured.length > 0 ? featured : projects.slice(0, 4).map((p) => p.title)).join(", ");
    return finalizeReply(
      hindi
        ? `Maine ab tak 20+ real-world apps ship kiye hain, jinme ${list} mere favorite hain. Kisi bhi project ko filter ya open karne ko bol sakte hain!`
        : `I've shipped 20+ apps so far, with ${list} as my flagship builds. Ask me to filter or open any of them right on the page!`,
      actions.length > 0 ? actions : [{ type: "scroll", target: "#projects", label: "Browse Projects" }],
      "portfolio-ai",
    );
  }

  if (/\b(education|college|university|ikgptu|degree|b\.?tech|study|cohort|padhai)\b/i.test(q)) {
    const edu = education[0];
    return finalizeReply(
      edu
        ? hindi
          ? `Main abhi ${edu.institution} (${edu.location}) se ${edu.degree} (${edu.period}) kar raha hoon.`
          : `I'm currently pursuing my ${edu.degree} at ${edu.institution} (${edu.period}) in ${edu.location}.`
        : `I'm pursuing my B.Tech in Computer Science & Engineering.`,
      actions.length > 0 ? actions : [{ type: "scroll", target: "#about", label: "View Education" }],
      "portfolio-ai",
    );
  }

  if (/\b(achievement|award|medal|hackathon|samsung|nss|gfg|leadership|honor|training)\b/i.test(q)) {
    const titles = achievements.map((a) => a.title).join(", ");
    return finalizeReply(
      hindi ? `Meri kuch highlights me ${titles} shamil hain.` : `A few highlights I'm proud of: ${titles}.`,
      actions.length > 0 ? actions : [{ type: "scroll", target: "#about", label: "See Achievements" }],
      "portfolio-ai",
    );
  }

  if (/\b(referral|discount|offer|partner|credit)\b/i.test(q)) {
    return finalizeReply(
      referrals.length > 0
        ? `Check out my Referrals icon in the footer — I've listed ${referrals.map((r) => r.title).join(", ")} there.`
        : `I haven't added any referral links right now, check the footer Referrals menu anytime.`,
      [{ type: "scroll", target: "#contact", label: "Go to Footer" }],
      "portfolio-ai",
    );
  }

  if (actions.length > 0) {
    return finalizeReply(
      hindi ? `Zaroor, main page par woh section/action chala raha hoon.` : `On it — executing that right on the portfolio page!`,
      actions,
      "portfolio-ai",
    );
  }

  return finalizeReply(
    hindi
      ? `Hey! Main ${profile.name} hoon. Mujhse projects filter karwayein, JD match check karein, QR card kholein, ya quick callback book karein!`
      : `Hey, I'm ${profile.name}'s portfolio agent! Ask me to filter projects, match a job description, switch themes, or open my QR card.`,
    [],
    "portfolio-ai",
  );
}

function buildGeminiConfig(data: PortfolioData, history: AssistantHistoryItem[]) {
  const context = {
    name: data.profile.name,
    role: data.profile.roleLine,
    location: data.profile.location,
    email: data.profile.email,
    github: data.profile.github,
    linkedin: data.profile.linkedin,
    availability: data.profile.isAvailable ? data.profile.availabilityText : "Open to opportunities",
    objective: data.profile.careerObjective,
    projects: data.projects.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      summary: p.summary,
      techStack: p.techStack,
    })),
    skills: data.skills,
    education: data.education,
    achievements: data.achievements,
  };

  const agentPrompt = [
    `You ARE ${data.profile.name}'s autonomous Portfolio Agent operating STRICTLY on his public portfolio pages (/, /resume, /card).`,
    "SCOPE RULE: You ONLY control or answer about this portfolio website and Vikash's career. Never attempt CMS/admin changes or unrelated tasks outside the portfolio.",
    "Speak naturally in first person ('I', 'my', or natural Hinglish 'main', 'mera' if the visitor uses Hindi/Hinglish). No markdown (**bold**, bullets) because replies may be spoken aloud. Keep reply to 1-3 crisp sentences.",
    'Available JSON actions you can include in "actions" (array, max 2) to control the portfolio UI directly:',
    '1. {"type":"scroll","target":"#projects"|"#skills"|"#github"|"#about"|"#contact"|"#","label":"..."}',
    '2. {"type":"filter_projects","category":"<exact category or All>","query":"<optional search>","openProjectId":"<optional exact project id>","label":"..."}',
    '3. {"type":"switch_theme","presetId":"obsidian-gold"|"royal-amber"|"emerald-platinum"|"ivory-bronze"|"white-black","label":"..."}',
    '4. {"type":"open_panel","panel":"jd_match"|"callback","label":"..."}',
    '5. {"type":"route","target":"/resume"|"/card","label":"..."}',
    '6. {"type":"external","target":"<exact github/linkedin/project URL from data>","label":"..."}',
    `Portfolio data: ${JSON.stringify(context)}`,
  ].join(" ");

  const historyContents = history.slice(-6).map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.text }],
  }));

  return { agentPrompt, historyContents };
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  contents: Array<{ role: string; parts: Array<Record<string, unknown>> }>,
  jsonMode = false,
  contextLabel = "Assistant",
): Promise<string | null> {
  const models = [
    process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
  ];
  let lastError = "Gemini API unreachable";
  for (const model of Array.from(new Set(models))) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: jsonMode ? 420 : 220,
              ...(jsonMode ? { responseMimeType: "application/json" } : {}),
            },
          }),
        },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (raw) return raw;
        lastError = `${model} returned empty candidate`;
      } else {
        lastError = `${model} HTTP ${res.status}`;
      }
    } catch (err) {
      lastError = err instanceof Error ? `${model}: ${err.message}` : `${model}: ${String(err)}`;
    } finally {
      clearTimeout(timeout);
    }
  }
  await reportSystemAlert("Gemini API Error", lastError, contextLabel);
  return null;
}

export async function answerAsVikash(
  question: string,
  data: PortfolioData,
  history: AssistantHistoryItem[] = [],
): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const heuristicActions = detectPortfolioActions(question.toLowerCase(), data);
  if (!apiKey) {
    return generateGroundedReply(question, data);
  }

  try {
    const { agentPrompt, historyContents } = buildGeminiConfig(data, history);
    const raw = await callGemini(
      apiKey,
      agentPrompt,
      [
        ...historyContents,
        {
          role: "user",
          parts: [
            {
              text: `Visitor message: ${JSON.stringify(question)}. Respond with JSON only: {"reply":"...","actions":[]}`,
            },
          ],
        },
      ],
      true,
      "Assistant Text",
    );

    if (raw) {
      let reply = "";
      let parsedActions: AssistantAction[] = [];
      try {
        const parsed = JSON.parse(raw) as { reply?: string; actions?: unknown };
        reply = (parsed.reply ?? "").replace(/[*_`#]+/g, "").trim();
        parsedActions = sanitizeAgentActions(parsed.actions, data);
      } catch {
        reply = raw.replace(/[*_`#]+/g, "").trim();
      }
      if (reply) {
        const combined = parsedActions.length > 0 ? parsedActions : heuristicActions;
        return finalizeReply(reply, combined, "gemini");
      }
    }
  } catch {
    // Fall back cleanly to local portfolio agent
  }

  return generateGroundedReply(question, data);
}

export async function answerAudioAsVikash(
  audioBase64: string,
  mimeType: string,
  data: PortfolioData,
  history: AssistantHistoryItem[] = [],
): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      reply: "Voice audio transcription requires GEMINI_API_KEY, or try Chrome's live speech recognition.",
      engine: "portfolio-ai",
    };
  }

  const cleanMime = mimeType.split(";")[0]?.trim() || "audio/webm";
  try {
    const { agentPrompt, historyContents } = buildGeminiConfig(data, history);
    const raw = await callGemini(
      apiKey,
      agentPrompt,
      [
        ...historyContents,
        {
          role: "user",
          parts: [
            {
              text: 'Listen to the visitor audio (English or Hinglish). Return JSON only: {"transcript":"what visitor asked","reply":"your 1-3 sentence first-person reply","actions":[]}.',
            },
            { inlineData: { mimeType: cleanMime, data: audioBase64 } },
          ],
        },
      ],
      true,
      "Assistant Voice",
    );

    if (raw) {
      let transcript = "";
      let reply = "";
      let parsedActions: AssistantAction[] = [];
      try {
        const parsed = JSON.parse(raw) as { transcript?: string; reply?: string; actions?: unknown };
        transcript = (parsed.transcript ?? "").trim();
        reply = (parsed.reply ?? "").replace(/[*_`#]+/g, "").trim();
        parsedActions = sanitizeAgentActions(parsed.actions, data);
      } catch {
        reply = raw.replace(/[*_`#]+/g, "").trim();
      }
      if (reply) {
        const heuristic = detectPortfolioActions(`${transcript} ${reply}`.toLowerCase(), data);
        return finalizeReply(reply, parsedActions.length > 0 ? parsedActions : heuristic, "gemini", {
          ...(transcript ? { transcript } : {}),
        });
      }
    }
  } catch {
    // Handled below
  }

  return {
    reply: "Sorry, I couldn't hear that clearly — please tap the mic and try once more.",
    engine: "portfolio-ai",
  };
}

export async function evaluateJdMatch(jdText: string, data: PortfolioData): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const allSkills = data.skills.flatMap((g) => g.items);
  const projectMap = new Map(data.projects.map((p) => [p.id, p]));

  if (apiKey) {
    try {
      const { agentPrompt } = buildGeminiConfig(data, []);
      const raw = await callGemini(
        apiKey,
        agentPrompt,
        [
          {
            role: "user",
            parts: [
              {
                text: `Evaluate how well ${data.profile.name} fits this Job Description. Return JSON only: {"score":0-100,"verdict":"Strong Fit|Good Fit|Solid Match","matchedSkills":["..."],"gaps":["..."],"recommendedProjectIds":["exact id"],"reply":"2 crisp sentences pitching fit & relevant builds"}. Job Description:\n${jdText.slice(0, 3500)}`,
              },
            ],
          },
        ],
        true,
        "JD Matcher",
      );
      if (raw) {
        const parsed = JSON.parse(raw) as {
          score?: number;
          verdict?: string;
          matchedSkills?: string[];
          gaps?: string[];
          recommendedProjectIds?: string[];
          reply?: string;
        };
        const score = Math.max(25, Math.min(98, Math.round(Number(parsed.score) || 82)));
        const recProjects = (parsed.recommendedProjectIds ?? [])
          .map((id) => projectMap.get(id))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .slice(0, 3)
          .map((p) => ({ id: p.id, title: p.title }));

        const fallbackProjects =
          recProjects.length > 0
            ? recProjects
            : data.projects.slice(0, 2).map((p) => ({ id: p.id, title: p.title }));

        const reply =
          (parsed.reply ?? "").replace(/[*_`#]+/g, "").trim() ||
          `I scored a ${score}% match for this role based on my experience in ${(parsed.matchedSkills ?? allSkills.slice(0, 4)).slice(0, 4).join(", ")}.`;

        return finalizeReply(
          reply,
          [{ type: "open_panel", panel: "callback", label: "Book Callback" }],
          "gemini",
          {
            jdMatch: {
              score,
              verdict: parsed.verdict || (score >= 80 ? "Strong Fit" : "Good Fit"),
              matchedSkills: (parsed.matchedSkills ?? []).slice(0, 8),
              gaps: (parsed.gaps ?? []).slice(0, 3),
              recommendedProjects: fallbackProjects,
            },
          },
        );
      }
    } catch {
      // Fall back to deterministic skill overlap scorer
    }
  }

  const jdLower = jdText.toLowerCase();
  const matchedSkills = allSkills.filter((skill) => {
    const token = skill.toLowerCase().replace(/\(.*\)/g, "").trim();
    return token.length > 1 && jdLower.includes(token.split(/\s+/)[0] ?? token);
  });
  const recommendedProjects = data.projects
    .map((p) => {
      const hits = p.techStack.filter((t) => jdLower.includes(t.toLowerCase().replace(/\.js/i, ""))).length;
      return { project: p, hits };
    })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2)
    .map(({ project }) => ({ id: project.id, title: project.title }));

  const score = Math.min(95, Math.max(58, 52 + matchedSkills.length * 7 + recommendedProjects.length * 6));
  return finalizeReply(
    `Based on your job description, I match ${score}% — especially across ${
      (matchedSkills.length > 0 ? matchedSkills : allSkills.slice(0, 4)).slice(0, 4).join(", ")
    } and builds like ${recommendedProjects.map((p) => p.title).join(" & ")}.`,
    [{ type: "open_panel", panel: "callback", label: "Book Callback" }],
    "portfolio-ai",
    {
      jdMatch: {
        score,
        verdict: score >= 80 ? "Strong Fit" : "Good Fit",
        matchedSkills: (matchedSkills.length > 0 ? matchedSkills : allSkills.slice(0, 5)).slice(0, 8),
        gaps: ["Role-specific domain onboarding"],
        recommendedProjects,
      },
    },
  );
}
