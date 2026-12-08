import { after, connection, NextResponse } from "next/server";
import { z } from "zod";
import { addAiLog } from "@/lib/ai-logs-store";
import { answerAsVikash, answerAudioAsVikash, evaluateJdMatch } from "@/lib/assistant-engine";
import { readLivePortfolio } from "@/lib/portfolio-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { reportSystemAlert } from "@/lib/system-alerts";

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
    inputMode: z.enum(["text", "voice"]).optional(),
    history: historySchema,
  }),
  z.object({
    audioBase64: z.string().min(100).max(2_000_000),
    audioMimeType: z.string().regex(/^audio\/(webm|mp4|mpeg|ogg|wav|aac)/i),
    history: historySchema,
  }),
  z.object({
    jdText: z.string().trim().min(10).max(4000),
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Assistant unavailable" }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a question, JD, or short voice clip." }, { status: 400 });
  }

  try {
    const portfolio = await readLivePortfolio();
    const payload = parsed.data;
    const history = payload.history ?? [];

    const result =
      "audioBase64" in payload
        ? await answerAudioAsVikash(payload.audioBase64, payload.audioMimeType, portfolio, history)
        : "jdText" in payload
          ? await evaluateJdMatch(payload.jdText, portfolio)
          : await answerAsVikash(payload.message, portfolio, history);

    const loggedQuestion =
      "audioBase64" in payload
        ? result.transcript?.trim() || "(Voice audio message)"
        : "jdText" in payload
          ? `JD Match: ${payload.jdText.slice(0, 260)}`
          : payload.message;
    const inputMode = "audioBase64" in payload ? "voice" : "text";

    after(async () => {
      try {
        await addAiLog({
          question: loggedQuestion,
          reply: result.reply,
          inputMode,
          engine: result.engine,
        });
      } catch (err) {
        await reportSystemAlert("AI Logs DB Failure", err, "POST /api/assistant");
      }
    });

    return NextResponse.json(result);
  } catch (err) {
    await reportSystemAlert("Assistant API Error", err, "POST /api/assistant");
    return NextResponse.json({ error: "Assistant unavailable" }, { status: 500 });
  }
}
