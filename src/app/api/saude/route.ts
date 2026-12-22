import { db } from "@/server/db";
export const dynamic = "force-dynamic";
export async function GET() {
  try { await (await db()).execute("SELECT 1"); return Response.json({ ok: true }); }
  catch { return Response.json({ ok: false }, { status: 503 }); }
}
