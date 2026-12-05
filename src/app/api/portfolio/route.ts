import { revalidatePath } from "next/cache";
import { connection, NextResponse } from "next/server";
import { isCmsAuthenticated } from "@/lib/auth";
import { portfolioSchema } from "@/lib/portfolio-schema";
import { readPortfolio, resetPortfolio, savePortfolio } from "@/lib/portfolio-store";

export async function GET() {
  await connection();
  const data = await readPortfolio();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PUT(request: Request) {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const payload = await request.json();
    const parsed = portfolioSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const saved = await savePortfolio(parsed.data);
    revalidatePath("/");
    return NextResponse.json({ ok: true, data: saved });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}

export async function POST(request: Request) {
  if (!(await isCmsAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { action?: string };
    if (body.action !== "reset") {
      return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
    }
    const data = await resetPortfolio();
    revalidatePath("/");
    return NextResponse.json({ ok: true, data });
  } catch {
    return NextResponse.json({ error: "Reset failed" }, { status: 500 });
  }
}
