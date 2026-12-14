import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { RETEA_URL } from "@/lib/retea";

export const dynamic = "force-dynamic";

/**
 * 14.12.2026 (owner: oferta ADR Sud-Est cere vizitatorii unici pe fiecare ziar):
 * citește din Rețeaua Expres traficul Google Analytics al unor ziare.
 * Doar citire. ?slugs=braila-expres,galati-expres&days=30
 */
export async function GET(req: NextRequest) {
  if (!getSession() && verifyExtensionKey(req)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }
  const key = process.env.RETEA_KEY;
  if (!key) return NextResponse.json({ ok: false, error: "RETEA_KEY lipsește" }, { status: 503 });
  const q = req.nextUrl.searchParams;
  const days = Math.min(365, Math.max(1, Number(q.get("days")) || 30));
  const slugs = (q.get("slugs") || "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{2,40}$/.test(s)).slice(0, 12);
  if (q.get("cu_boti") === "1") {
    const r = await fetch(`${RETEA_URL}/api/admin/trafic?cu_boti=1&zile=${days}&ziare=${slugs.join(",")}&key=${encodeURIComponent(key)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    return NextResponse.json(r.ok ? await r.json() : { ok: false, eroare: `HTTP ${r.status}` });
  }
  const rezultate: Record<string, unknown> = {};
  for (const slug of slugs) {
    try {
      const r = await fetch(`${RETEA_URL}/api/admin/ga-data?slug=${slug}&days=${days}&key=${encodeURIComponent(key)}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
      rezultate[slug] = r.ok ? await r.json() : { eroare: `HTTP ${r.status}` };
    } catch (e) {
      rezultate[slug] = { eroare: e instanceof Error ? e.message : "eroare" };
    }
  }
  return NextResponse.json({ ok: true, days, rezultate });
}
