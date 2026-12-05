import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { answerAsVikash } from "@/lib/assistant-engine";
import { readPortfolio } from "@/lib/portfolio-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const requestSchema = z.object({
  message: z.string().trim().min(1).max(500),
});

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
      return NextResponse.json({ error: "Please enter a question (max 500 chars)." }, { status: 400 });
    }
    const portfolio = await readPortfolio();
    const result = await answerAsVikash(parsed.data.message, portfolio);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Assistant unavailable" }, { status: 400 });
  }
}
