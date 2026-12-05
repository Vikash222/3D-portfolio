import { connection, NextResponse } from "next/server";
import { clearAiLogs, deleteAiLog, readAiLogs } from "@/lib/ai-logs-store";
import { requireCmsAuth } from "@/lib/auth";

export async function GET() {
  await connection();
  const auth = await requireCmsAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const logs = await readAiLogs();
  return NextResponse.json({ logs }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const auth = await requireCmsAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  const clearAll = params.get("all") === "1";

  if (!id && !clearAll) {
    return NextResponse.json({ error: "Missing log id" }, { status: 400 });
  }
  const logs = clearAll ? await clearAiLogs() : await deleteAiLog(id!);
  return NextResponse.json({ ok: true, logs });
}
