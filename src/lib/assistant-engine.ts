import type { PortfolioData } from "./portfolio-schema";
import { normalizeExternalUrl } from "./url";

export interface AssistantAction {
  type: "scroll" | "route" | "external";
  target: string;
  label: string;
}

export interface AssistantHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantReply {
  reply: string;
  transcript?: string;
  action?: AssistantAction;
  engine: "gemini" | "portfolio-ai";
}

function isHinglish(q: string): boolean {
  return /\b(kya|kaun|kon|kaise|kaha|kahan|batao|bata|dikhao|dikha|bhai|kar|karte|karo|padh|padhai|naam|tum|aap|mera|meri|mere|kitne|kaam|chahiye|hai|ho|hun|hoon|haan|nahi)\b/i.test(
    q,
  );
}

function detectNavigationAction(q: string, data: PortfolioData): AssistantAction | undefined {
  if (/\b(resume|cv|printable)\b/i.test(q)) {
    return { type: "route", target: "/resume", label: "Open Synced Resume" };
  }
  if (/\b(github|repo|code)\b/i.test(q) && data.profile.github) {
    return { type: "external", target: normalizeExternalUrl(data.profile.github), label: "Open GitHub" };
  }
  if (/\blinkedin\b/i.test(q) && data.profile.linkedin) {
    return { type: "external", target: normalizeExternalUrl(data.profile.linkedin), label: "Open LinkedIn" };
  }
  if (/\b(projects?|work|apps?|builds?|portfolio)\b/i.test(q) && /\b(open|show|go|scroll|see|view|dikha|dikhao|khol|kholo)\b/i.test(q)) {
    return { type: "scroll", target: "#projects", label: "View Projects" };
  }
  if (/\b(skills?|stack|tech)\b/i.test(q) && /\b(open|show|go|scroll|see|view|dikha|dikhao|khol|kholo)\b/i.test(q)) {
    return { type: "scroll", target: "#skills", label: "View Skills" };
  }
  if (/\b(contact|email|mail|hire|message|reach)\b/i.test(q) && /\b(open|show|go|scroll|send|dikha|dikhao|khol|kholo)\b/i.test(q)) {
    return { type: "scroll", target: "#contact", label: "Go to Contact" };
  }
  if (/\b(about|education|college|achievements?|awards?|experience)\b/i.test(q) && /\b(open|show|go|scroll|dikha|dikhao)\b/i.test(q)) {
    return { type: "scroll", target: "#about", label: "View Experience" };
  }
  if (/\b(top|home|up|upar)\b/i.test(q) && /\b(scroll|go|back|jao)\b/i.test(q)) {
    return { type: "scroll", target: "#", label: "Back to Top" };
  }
  return undefined;
}

export function generateGroundedReply(question: string, data: PortfolioData): AssistantReply {
  const q = question.trim().toLowerCase();
  const hindi = isHinglish(q);
  const { profile, projects, skills, education, achievements, referrals } = data;
  const navAction = detectNavigationAction(q, data);

  const matchedProject = projects.find((p) => {
    const titleWords = p.title.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    return (
      p.title.toLowerCase().includes(q) ||
      titleWords.some((w) => q.includes(w)) ||
      p.techStack.some((t) => q.includes(t.toLowerCase()) && q.length > 4)
    );
  });

  if (matchedProject && !/(all projects|how many project|your projects|saare project)/i.test(q)) {
    const link = matchedProject.liveUrl || matchedProject.repoUrl;
    const reply = hindi
      ? `Haan, ${matchedProject.title} mera ${matchedProject.category} project hai jise maine ${matchedProject.techStack.join(", ")} se banaya hai. ${matchedProject.summary}`
      : `Yeah, ${matchedProject.title} is one of my favorite ${matchedProject.category} builds using ${matchedProject.techStack.join(", ")}. ${matchedProject.summary}`;
    return {
      reply,
      action: link
        ? { type: "external", target: normalizeExternalUrl(link), label: `Open ${matchedProject.title}` }
        : { type: "scroll", target: "#projects", label: "See Projects" },
      engine: "portfolio-ai",
    };
  }

  if (/\b(kaise ho|kya haal|how are you|how r u|how's it going|what's up|wassup|sab badhiya|theek ho)\b/i.test(q)) {
    return {
      reply: hindi
        ? `Main ekdam badhiya hoon! Aap batao, aap kaise ho aur mere portfolio me kya dekhna chahoge?`
        : `I'm doing great, thanks for asking! How are you doing, and what would you like to check out in my portfolio?`,
      engine: "portfolio-ai",
    };
  }

  if (/\b(thanks|thank you|shukriya|dhanyawad|thx)\b/i.test(q)) {
    return {
      reply: hindi
        ? `Are welcome! Kuch aur jaanna ho projects ya contact ke baare me toh zaroor poochhna.`
        : `Anytime! Let me know if you want to explore any projects or get in touch.`,
      engine: "portfolio-ai",
    };
  }

  if (/^(hi|hello|hey|namaste|hii+|hola|yo)\b/i.test(q) || /\b(who are you|about you|introduce|kaun ho|kon ho|kya karte)\b/i.test(q)) {
    const reply = hindi
      ? `Hey! Main ${profile.name} hoon — ${profile.location} se Full-Stack Web, Flutter aur AI/ML developer. Maine 20+ apps ship kiye hain; mere projects, tech stack ya resume ke baare me kuch bhi poochh sakte ho!`
      : `Hey! I'm ${profile.name}, a developer from ${profile.location} building full-stack web apps, mobile apps, and AI tools. Feel free to ask about any of my 20+ builds, tech stack, or open my resume anytime!`;
    return { reply, engine: "portfolio-ai" };
  }

  if (/\b(hire|hiring|intern|internships?|jobs?|roles?|available|opportunity|opportunities|work with|kaam)\b/i.test(q)) {
    const reply = hindi
      ? `${profile.isAvailable ? `Haan bilkul! ${profile.availabilityText}. ` : ""}Aap mujhe seedha ${profile.email} par email kar sakte hain ya neeche Contact form se message bhej sakte hain.`
      : `${profile.isAvailable ? `Yes, I'm actively looking! ${profile.availabilityText}. ` : ""}Drop me a quick message in the Contact section or email me at ${profile.email} and I'll reply fast.`;
    return {
      reply,
      action: { type: "scroll", target: "#contact", label: "Contact Vikash" },
      engine: "portfolio-ai",
    };
  }

  if (/\b(contact|email|mail|phone|reach|message|connect|linkedin|github)\b/i.test(q)) {
    const reply = hindi
      ? `Aap mujhe seedha ${profile.email} par mail kar sakte hain ya yahin Contact section se direct message bhej sakte hain — seedha mere inbox me aayega.`
      : `You can reach me directly at ${profile.email}, connect on GitHub, or send a quick message through the Contact form below.`;
    return {
      reply,
      action: navAction ?? { type: "scroll", target: "#contact", label: "Open Contact Form" },
      engine: "portfolio-ai",
    };
  }

  if (/\b(resume|cv|pdf)\b/i.test(q)) {
    return {
      reply: hindi
        ? `Bilkul, aap mera live resume yahan dekh aur PDF me save kar sakte hain.`
        : `Sure! You can view and print my live synced resume right here.`,
      action: { type: "route", target: "/resume", label: "Open Resume" },
      engine: "portfolio-ai",
    };
  }

  if (/\b(skills?|stack|languages?|frameworks?|tech|python|flutter|react|next|ai|ml|databases?)\b/i.test(q)) {
    const top = skills.map((g) => g.items.slice(0, 3).join(", ")).join(", ");
    return {
      reply: hindi
        ? `Main mostly ${top} par kaam karta hoon — frontend, mobile apps (Flutter), backend databases aur Computer Vision/AI sab handle kar leta hoon.`
        : `I mainly build with ${top} — covering full-stack web, Flutter mobile apps, cloud databases, and applied AI.`,
      action: navAction ?? { type: "scroll", target: "#skills", label: "Explore Skills" },
      engine: "portfolio-ai",
    };
  }

  if (/\b(projects?|built|apps?|work|portfolio|hostel|survil|snackistan|cricket|arogya|ivr)\b/i.test(q)) {
    const featured = projects.filter((p) => p.featured).map((p) => p.title);
    const list = (featured.length > 0 ? featured : projects.slice(0, 4).map((p) => p.title)).join(", ");
    return {
      reply: hindi
        ? `Maine ab tak 20+ real-world apps ship kiye hain, jinme ${list} mere favorite hain. Kisi bhi project ka naam bolo, details batata hoon!`
        : `I've shipped 20+ apps so far, with ${list} as my flagship builds. Ask me about any of them for the full breakdown!`,
      action: navAction ?? { type: "scroll", target: "#projects", label: "Browse Projects" },
      engine: "portfolio-ai",
    };
  }

  if (/(education|college|university|ikgptu|degree|b\.?tech|study|cohort|padhai)/i.test(q)) {
    const edu = education[0];
    return {
      reply: edu
        ? hindi
          ? `Main abhi ${edu.institution} (${edu.location}) se ${edu.degree} (${edu.period}) kar raha hoon.`
          : `I'm currently pursuing my ${edu.degree} at ${edu.institution} (${edu.period}) in ${edu.location}.`
        : `I'm pursuing my B.Tech in Computer Science & Engineering.`,
      action: navAction ?? { type: "scroll", target: "#about", label: "View Education" },
      engine: "portfolio-ai",
    };
  }

  if (/(achievement|award|medal|hackathon|samsung|nss|gfg|leadership|honor|training)/i.test(q)) {
    const titles = achievements.map((a) => a.title).join(", ");
    return {
      reply: hindi
        ? `Meri kuch highlights me ${titles} shamil hain.`
        : `A few highlights I'm proud of: ${titles}.`,
      action: navAction ?? { type: "scroll", target: "#about", label: "See Achievements" },
      engine: "portfolio-ai",
    };
  }

  if (/(referral|discount|offer|partner|credit)/i.test(q)) {
    return {
      reply:
        referrals.length > 0
          ? `Check out my Referrals icon in the footer — I've listed ${referrals.map((r) => r.title).join(", ")} there.`
          : `I haven't added any referral links right now, check the footer Referrals menu anytime.`,
      action: { type: "scroll", target: "#contact", label: "Go to Footer" },
      engine: "portfolio-ai",
    };
  }

  if (navAction) {
    return {
      reply: hindi
        ? `Zaroor, main aapko ${navAction.label.replace(/^(Open|View|Go to)\s+/i, "")} par le chalta hoon.`
        : `On it — opening ${navAction.label.replace(/^(Open|View|Go to)\s+/i, "")}.`,
      action: navAction,
      engine: "portfolio-ai",
    };
  }

  return {
    reply: hindi
      ? `Hey! Main ${profile.name} hoon. Aap mujhse mere projects (jaise Hostel Kavach, SurvilAI-2, Snackistan), skills, college ya internship availability ke baare me poochh sakte ho.`
      : `Hey, I'm ${profile.name}! Ask me anything about my projects like Hostel Kavach or SurvilAI-2, my tech stack, or how we can work together.`,
    engine: "portfolio-ai",
  };
}

function buildGeminiConfig(data: PortfolioData, history: AssistantHistoryItem[]) {
  const context = {
    name: data.profile.name,
    role: data.profile.roleLine,
    location: data.profile.location,
    email: data.profile.email,
    website: data.profile.website,
    github: data.profile.github,
    linkedin: data.profile.linkedin,
    availability: data.profile.isAvailable ? data.profile.availabilityText : "Open to opportunities",
    objective: data.profile.careerObjective,
    projects: data.projects.map((p) => ({
      title: p.title,
      category: p.category,
      summary: p.summary,
      techStack: p.techStack,
    })),
    skills: data.skills,
    education: data.education,
    achievements: data.achievements,
  };

  const systemPrompt = [
    `You ARE ${data.profile.name} chatting directly with a visitor on your personal portfolio website.`,
    "Speak naturally in first person ('I', 'my', or natural Hinglish 'main', 'mera' if the visitor writes or speaks in Hindi/Hinglish).",
    "Sound warm, human, sharp, and genuine — like a passionate 20-year-old software & AI builder texting or talking on a quick call.",
    "NEVER say 'As an AI', 'Vikash is...', or use markdown formatting (**bold**, bullet points, asterisks) because replies may also be spoken aloud by voice synthesis.",
    "Keep replies concise (1 to 3 short natural sentences).",
    `Only state facts grounded in this portfolio data: ${JSON.stringify(context)}`,
  ].join(" ");

  const historyContents = history.slice(-6).map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.text }],
  }));

  return { systemPrompt, historyContents };
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  contents: Array<{ role: string; parts: Array<Record<string, unknown>> }>,
  jsonMode = false,
): Promise<string | null> {
  const models = [
    process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
  ];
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
              temperature: 0.7,
              maxOutputTokens: jsonMode ? 320 : 220,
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
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

export async function answerAsVikash(
  question: string,
  data: PortfolioData,
  history: AssistantHistoryItem[] = [],
): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const navAction = detectNavigationAction(question.toLowerCase(), data);
  if (!apiKey) {
    return generateGroundedReply(question, data);
  }

  try {
    const { systemPrompt, historyContents } = buildGeminiConfig(data, history);
    const rawText = await callGemini(apiKey, systemPrompt, [
      ...historyContents,
      { role: "user", parts: [{ text: question }] },
    ]);
    const cleaned = rawText?.replace(/[*_`#]+/g, "").trim();
    if (cleaned) {
      return { reply: cleaned, ...(navAction ? { action: navAction } : {}), engine: "gemini" };
    }
  } catch {
    // Fall back cleanly to local grounded portfolio AI engine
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
    const { systemPrompt, historyContents } = buildGeminiConfig(data, history);
    const raw = await callGemini(
      apiKey,
      systemPrompt,
      [
        ...historyContents,
        {
          role: "user",
          parts: [
            {
              text: 'Listen carefully to the visitor voice message (English or Hinglish). Return JSON only: {"transcript":"what visitor asked","reply":"your natural 1-3 sentence first-person answer without markdown"}. If the audio has no clear speech, set transcript to "" and politely ask them to repeat.',
            },
            { inlineData: { mimeType: cleanMime, data: audioBase64 } },
          ],
        },
      ],
      true,
    );

    if (raw) {
      let transcript = "";
      let reply = "";
      try {
        const parsed = JSON.parse(raw) as { transcript?: string; reply?: string };
        transcript = (parsed.transcript ?? "").trim();
        reply = (parsed.reply ?? "").replace(/[*_`#]+/g, "").trim();
      } catch {
        reply = raw.replace(/[*_`#]+/g, "").trim();
      }
      if (reply) {
        const navAction = detectNavigationAction(`${transcript} ${reply}`.toLowerCase(), data);
        return {
          reply,
          ...(transcript ? { transcript } : {}),
          ...(navAction ? { action: navAction } : {}),
          engine: "gemini",
        };
      }
    }
  } catch {
    // Handled by fallback message below
  }

  return {
    reply: "Sorry, I couldn't hear that clearly — please tap the mic and try once more.",
    engine: "portfolio-ai",
  };
}
