import type { PortfolioData } from "./portfolio-schema";
import { normalizeExternalUrl } from "./url";

export interface AssistantAction {
  type: "scroll" | "route" | "external";
  target: string;
  label: string;
}

export interface AssistantReply {
  reply: string;
  action?: AssistantAction;
  engine: "gemini" | "portfolio-ai";
}

function detectNavigationAction(q: string, data: PortfolioData): AssistantAction | undefined {
  if (/(resume|cv\b|printable)/i.test(q)) {
    return { type: "route", target: "/resume", label: "Open Synced Resume" };
  }
  if (/(github|repo|code)/i.test(q) && data.profile.github) {
    return { type: "external", target: normalizeExternalUrl(data.profile.github), label: "Open GitHub" };
  }
  if (/linkedin/i.test(q) && data.profile.linkedin) {
    return { type: "external", target: normalizeExternalUrl(data.profile.linkedin), label: "Open LinkedIn" };
  }
  if (/(project|work|app|build|portfolio)/i.test(q) && /(open|show|go|scroll|see|view)/i.test(q)) {
    return { type: "scroll", target: "#projects", label: "View Projects" };
  }
  if (/(skill|stack|tech)/i.test(q) && /(open|show|go|scroll|see|view)/i.test(q)) {
    return { type: "scroll", target: "#skills", label: "View Skills" };
  }
  if (/(contact|email|mail|hire|message|reach)/i.test(q) && /(open|show|go|scroll|send)/i.test(q)) {
    return { type: "scroll", target: "#contact", label: "Go to Contact" };
  }
  if (/(about|education|college|achievement|award|experience)/i.test(q) && /(open|show|go|scroll)/i.test(q)) {
    return { type: "scroll", target: "#about", label: "View Experience" };
  }
  if (/(top|home|up)/i.test(q) && /(scroll|go|back)/i.test(q)) {
    return { type: "scroll", target: "#", label: "Back to Top" };
  }
  return undefined;
}

export function generateGroundedReply(question: string, data: PortfolioData): AssistantReply {
  const q = question.trim().toLowerCase();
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

  if (matchedProject && !/(all projects|how many project|your projects)/i.test(q)) {
    const link = matchedProject.liveUrl || matchedProject.repoUrl;
    return {
      reply: `I built ${matchedProject.title} (${matchedProject.category}) using ${matchedProject.techStack.join(", ")}. ${matchedProject.summary}`,
      action: link
        ? { type: "external", target: normalizeExternalUrl(link), label: `Open ${matchedProject.title}` }
        : { type: "scroll", target: "#projects", label: "See Projects" },
      engine: "portfolio-ai",
    };
  }

  if (/^(hi|hello|hey|namaste|hii+|hola|yo)\b/i.test(q) || /(who are you|about you|introduce)/i.test(q)) {
    return {
      reply: `Hey! I'm ${profile.name}'s AI assistant. ${profile.name} is a ${profile.roleLine} based in ${profile.location}. Ask me about his 20+ production projects, tech stack, Samsung Innovation Campus AI training, or say "open resume" to navigate by voice!`,
      engine: "portfolio-ai",
    };
  }

  if (/(hire|intern|internship|job|role|available|opportunit|work with)/i.test(q)) {
    return {
      reply: `${profile.isAvailable ? `Yes! ${profile.availabilityText}. ` : ""}${profile.careerObjective} You can email ${profile.email} or drop a direct message in the Contact section.`,
      action: { type: "scroll", target: "#contact", label: "Contact Vikash" },
      engine: "portfolio-ai",
    };
  }

  if (/(contact|email|mail|phone|reach|message|connect|linkedin|github)/i.test(q)) {
    const channels = [
      `email (${profile.email})`,
      profile.github ? `GitHub (${profile.github.replace(/^https?:\/\//, "")})` : "",
      profile.linkedin ? "LinkedIn" : "",
    ]
      .filter(Boolean)
      .join(", ");
    return {
      reply: `You can reach ${profile.name} directly via ${channels}, or send an instant message from the Contact form right here on the page.`,
      action: navAction ?? { type: "scroll", target: "#contact", label: "Open Contact Form" },
      engine: "portfolio-ai",
    };
  }

  if (/(resume|cv\b|pdf)/i.test(q)) {
    return {
      reply: `You can view and print ${profile.name}'s live CMS-synced resume at /resume, or download his uploaded PDF resume directly.`,
      action: { type: "route", target: "/resume", label: "Open Resume" },
      engine: "portfolio-ai",
    };
  }

  if (/(skill|stack|language|framework|tech|python|flutter|react|next|ai|ml|database)/i.test(q)) {
    const summary = skills.map((g) => `${g.category}: ${g.items.slice(0, 5).join(", ")}`).join(" | ");
    return {
      reply: `${profile.name}'s core stack spans ${summary}.`,
      action: navAction ?? { type: "scroll", target: "#skills", label: "Explore Skills" },
      engine: "portfolio-ai",
    };
  }

  if (/(project|built|app|work|portfolio|hostel|survil|snackistan|cricket|arogya|ivr)/i.test(q)) {
    const featured = projects.filter((p) => p.featured).map((p) => p.title);
    const list = (featured.length > 0 ? featured : projects.slice(0, 4).map((p) => p.title)).join(", ");
    return {
      reply: `${profile.name} has shipped 20+ production apps, with ${projects.length} featured here including ${list}. Ask about any specific project to hear its full stack and impact!`,
      action: navAction ?? { type: "scroll", target: "#projects", label: "Browse Projects" },
      engine: "portfolio-ai",
    };
  }

  if (/(education|college|university|ikgptu|degree|b\.?tech|study|cohort)/i.test(q)) {
    const edu = education[0];
    return {
      reply: edu
        ? `${profile.name} is pursuing his ${edu.degree} at ${edu.institution} (${edu.period}) in ${edu.location}.`
        : `${profile.name} is a B.Tech Computer Science Engineering undergraduate.`,
      action: navAction ?? { type: "scroll", target: "#about", label: "View Education" },
      engine: "portfolio-ai",
    };
  }

  if (/(achievement|award|medal|hackathon|samsung|nss|gfg|leadership|honor|training)/i.test(q)) {
    const titles = achievements.map((a) => `${a.title} (${a.badge})`).join("; ");
    return {
      reply: `Key highlights include: ${titles}.`,
      action: navAction ?? { type: "scroll", target: "#about", label: "See Achievements" },
      engine: "portfolio-ai",
    };
  }

  if (/(referral|discount|offer|partner|credit)/i.test(q)) {
    return {
      reply:
        referrals.length > 0
          ? `${profile.name} shares ${referrals.length} curated referral link(s) in the footer Referrals menu (${referrals.map((r) => r.title).join(", ")}).`
          : `No referral links are published right now, but you can check the Referrals icon in the footer anytime.`,
      action: { type: "scroll", target: "#contact", label: "Go to Footer" },
      engine: "portfolio-ai",
    };
  }

  if (navAction) {
    return {
      reply: `Sure — taking you to ${navAction.label.replace(/^(Open|View|Go to)\s+/i, "")}.`,
      action: navAction,
      engine: "portfolio-ai",
    };
  }

  return {
    reply: `I'm ${profile.name}'s portfolio assistant! I can tell you about his ${projects.length} featured projects (like Hostel Kavach, SurvilAI-2, and Snackistan), technical skills, IKGPTU education, Samsung Innovation Campus AI training, or help you contact him directly.`,
    engine: "portfolio-ai",
  };
}

export async function answerAsVikash(
  question: string,
  data: PortfolioData,
): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const navAction = detectNavigationAction(question.toLowerCase(), data);
  if (!apiKey) {
    return generateGroundedReply(question, data);
  }

  try {
    const context = {
      name: data.profile.name,
      role: data.profile.roleLine,
      location: data.profile.location,
      email: data.profile.email,
      website: data.profile.website,
      github: data.profile.github,
      linkedin: data.profile.linkedin,
      availability: data.profile.isAvailable ? data.profile.availabilityText : "Not listed",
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

    const models = [
      process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
      "gemini-2.0-flash",
    ];
    for (const model of Array.from(new Set(models))) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `You are ${data.profile.name}'s personal AI portfolio twin speaking in first person ("I", "my"). Be concise (2-3 sentences max), friendly, and strictly factual based only on this JSON:\n${JSON.stringify(context)}\n\nVisitor asks: ${question}`,
                  },
                ],
              },
            ],
            generationConfig: { temperature: 0.4, maxOutputTokens: 200 },
          }),
        },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return { reply: text, ...(navAction ? { action: navAction } : {}), engine: "gemini" };
        }
      }
    }
  } catch {
    // Fall back seamlessly to local grounded portfolio AI engine
  }

  return generateGroundedReply(question, data);
}
