import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { answerAsVikash, answerAudioAsVikash } from "@/lib/assistant-engine";
import { readPortfolio } from "@/lib/portfolio-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const historySchema = z
  .array(
    z.object({
      role: z.enum(["user", "assistant"]),
      text: z.string().max(600),
    }),
  )
  .max(8)
  .optional();

const requestSchema = z.union([
  z.object({
    message: z.string().trim().min(1).max(500),
    history: historySchema,
  }),
  z.object({
    audioBase64: z.string().min(100).max(2_000_000),
    audioMimeType: z.string().regex(/^audio\/(webm|mp4|mpeg|ogg|wav|aac)/i),
    history: historySchema,
  }),
]);

export async function POST(request: Request) {
  await connection();
  const ip = getClientIp(request);
  const rate = await checkRateLimit(`ai:${ip}`, 25, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  try {
    const body = await request.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a question or record a short voice clip." }, { status: 400 });
    }
    const portfolio = await readPortfolio();
    const result =
      "audioBase64" in parsed.data
        ? await answerAudioAsVikash(
            parsed.data.audioBase64,
            parsed.data.audioMimeType,
            portfolio,
            parsed.data.history ?? [],
          )
        : await answerAsVikash(parsed.data.message, portfolio, parsed.data.history ?? []);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Assistant unavailable" }, { status: 400 });
  }
}
