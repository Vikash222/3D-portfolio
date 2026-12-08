import { z } from "zod";

export const themePresetSchema = z.enum([
  "obsidian-gold",
  "royal-amber",
  "emerald-platinum",
  "ivory-bronze",
  "white-black",
]);

export const metricSchema = z.object({
  id: z.string().min(1),
  value: z.string().min(1),
  label: z.string().min(1),
});

export const projectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  summary: z.string().min(1),
  techStack: z.array(z.string()),
  repoUrl: z.string(),
  liveUrl: z.string(),
  imageUrl: z.string(),
  featured: z.boolean(),
});

export const skillGroupSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  items: z.array(z.string()),
});

export const educationSchema = z.object({
  id: z.string().min(1),
  institution: z.string().min(1),
  degree: z.string().min(1),
  period: z.string().min(1),
  location: z.string().min(1),
});

export const achievementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  badge: z.string().min(1),
  description: z.string().min(1),
});

export const mediaItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  url: z.string().min(1),
  kind: z.enum(["portrait", "project", "document"]),
});

export const referralSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().min(1),
  badge: z.string(),
  description: z.string(),
});

export const idCardSchema = z.object({
  enabled: z.boolean().optional().default(true),
  headline: z.string().optional().default("Full-Stack Web, Mobile & AI/ML Developer"),
  tagline: z
    .string()
    .optional()
    .default("Available for Software Engineering, Full-Stack & AI/ML opportunities."),
  phone: z.string().optional().default("+91 7493929836"),
  whatsapp: z.string().optional().default("+91 7493929836"),
  qrMode: z.enum(["vcard", "portfolio", "card", "resume", "custom"]).catch("vcard").default("vcard"),
  customQrUrl: z.string().optional().default(""),
  cardStyle: z
    .enum(["obsidian-gold", "emerald-platinum", "ivory-clean", "white-black"])
    .catch("obsidian-gold")
    .default("obsidian-gold"),
  showPhoto: z.boolean().optional().default(true),
  showQr: z.boolean().optional().default(true),
  showPhone: z.boolean().optional().default(true),
  showEmail: z.boolean().optional().default(true),
  showLinks: z.boolean().optional().default(true),
});

export const DEFAULT_ID_CARD: z.infer<typeof idCardSchema> = idCardSchema.parse({});

export const seoSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  keywords: z.string(),
  ogImageUrl: z.string(),
  googleVerificationCode: z.string().optional().default(""),
});

export const DEFAULT_SEO = {
  title: "Vikash Kumar Portfolio — Full-Stack, Mobile & AI/ML Developer (mrvikash.in)",
  description:
    "Official portfolio of Vikash Kumar (mrvikash) — Full-Stack Web, Flutter Mobile, and AI/ML Developer at IKGPTU Kapurthala. Explore 20+ production projects, resume, and contact details.",
  keywords:
    "Vikash, Vikash Kumar, Vikash Portfolio, Vikash Kumar Portfolio, mrvikash, mrvikash.in, Full-Stack Developer, Flutter Developer, AI ML Engineer, Next.js, React, IKGPTU, Kapurthala",
  ogImageUrl: "",
  googleVerificationCode: "",
};

export const portfolioSchema = z.object({
  profile: z.object({
    name: z.string().min(1),
    roleLine: z.string().min(1),
    location: z.string().min(1),
    email: z.string().email(),
    website: z.string(),
    github: z.string(),
    linkedin: z.string(),
    availabilityText: z.string(),
    isAvailable: z.boolean(),
    careerObjective: z.string().min(1),
    heroPortrait: z.string().min(1),
    aboutPortrait: z.string().min(1),
    contactPortrait: z.string().min(1),
    logoUrl: z.string().optional().default("/images/vikash-closeup.jpg"),
    resumeUrl: z.string(),
  }),
  theme: z.object({
    presetId: themePresetSchema,
    customAccent: z.string(),
    heroBadge: z.string(),
    footerText: z.string(),
  }),
  sections: z.object({
    showMetrics: z.boolean(),
    showProjects: z.boolean(),
    showSkills: z.boolean(),
    showAbout: z.boolean(),
    showEducation: z.boolean(),
    showAchievements: z.boolean(),
    showContact: z.boolean(),
    showWelcomeLoader: z.boolean().optional().default(true),
    showAiAssistant: z.boolean().optional().default(true),
    showGitHubStats: z.boolean().optional().default(true),
    syncGithubProjects: z.boolean().optional().default(true),
  }),
  metrics: z.array(metricSchema),
  projects: z.array(projectSchema),
  skills: z.array(skillGroupSchema),
  education: z.array(educationSchema),
  achievements: z.array(achievementSchema),
  media: z.array(mediaItemSchema),
  referrals: z.array(referralSchema).optional().default([]),
  idCard: idCardSchema.optional().default(DEFAULT_ID_CARD),
  seo: seoSchema.optional().default(DEFAULT_SEO),
  updatedAt: z.string(),
});

export type PortfolioData = z.infer<typeof portfolioSchema>;
export type ProjectItem = z.infer<typeof projectSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type AchievementItem = z.infer<typeof achievementSchema>;
export type EducationItem = z.infer<typeof educationSchema>;
export type MetricItem = z.infer<typeof metricSchema>;
export type MediaItem = z.infer<typeof mediaItemSchema>;
export type ReferralItem = z.infer<typeof referralSchema>;
export type IdCardConfig = z.infer<typeof idCardSchema>;
