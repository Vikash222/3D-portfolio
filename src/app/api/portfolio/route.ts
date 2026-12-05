import { revalidatePath } from "next/cache";
import { connection, NextResponse } from "next/server";
import { requireCmsAuth } from "@/lib/auth";
import { portfolioSchema } from "@/lib/portfolio-schema";
import { readPortfolio, resetPortfolio, savePortfolio } from "@/lib/portfolio-store";
import { reportSystemAlert } from "@/lib/system-alerts";

export async function GET() {
  await connection();
  try {
    const data = await readPortfolio();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    await reportSystemAlert("Portfolio DB Read Failure", err, "GET /api/portfolio");
    return NextResponse.json({ error: "Portfolio service unavailable" }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const parsed = portfolioSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  try {
    const saved = await savePortfolio(parsed.data);
    revalidatePath("/");
    revalidatePath("/resume");
    revalidatePath("/card");
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    await reportSystemAlert("Portfolio DB Save Failure", err, "PUT /api/portfolio");
    return NextResponse.json({ error: "Failed to save portfolio data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const body = (await request.json()) as { action?: string };
    if (body.action !== "reset") {
      return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
    }
    const data = await resetPortfolio();
    revalidatePath("/");
    revalidatePath("/resume");
    revalidatePath("/card");
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    await reportSystemAlert("Portfolio Reset Failure", err, "POST /api/portfolio");
    return NextResponse.json({ error: "Reset failed" }, { status: 500 });
  }
}
