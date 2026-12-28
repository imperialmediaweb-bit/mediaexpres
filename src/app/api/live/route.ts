import { NextResponse } from "next/server";
import { getLive, vizualizariFb } from "@/lib/live-retea";

/** 28.12.2026 (owner: „în timp real… doar total”) — cititorii rețelei acum, pentru blocul „Rețeaua, acum”. */
export const dynamic = "force-dynamic";

export async function GET() {
  const [d, fb] = await Promise.all([getLive(), vizualizariFb()]);
  return NextResponse.json(d ? { ok: true, ...d, fb } : { ok: false }, { headers: { "Cache-Control": "public, max-age=30" } });
}
