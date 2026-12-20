import { NextRequest, NextResponse } from "next/server";
import { afiliatDupaCod } from "@/lib/afiliati";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 20.12.2026 — formularul de comandă verifică dacă un cod de recomandare există (fără date despre partener). */
export async function GET(req: NextRequest) {
  const a = await afiliatDupaCod(req.nextUrl.searchParams.get("c") || "").catch(() => null);
  return NextResponse.json({ ok: Boolean(a) });
}
