import { NextRequest, NextResponse } from "next/server";
import { codPentruClic, gclidDinCerere } from "@/lib/google-clic";
import { creeazaLimita, ipDinCerere } from "@/lib/limita-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limita = creeazaLimita(20, 60 * 60 * 1000);

/**
 * 12.12.2026 — codul scurt (ex. G48213) pus in mesajul de WhatsApp al celui
 * venit din reclama Google. Citeste doar cookie-ul `me_gclid`; fara cookie = fara cod.
 */
export async function POST(req: NextRequest) {
  if (limita(ipDinCerere(req))) return NextResponse.json({ ok: false }, { status: 429 });
  const c = gclidDinCerere(req);
  if (!c) return NextResponse.json({ ok: true, cod: null });
  try {
    return NextResponse.json({ ok: true, cod: await codPentruClic(c.gclid, c.clicLa) });
  } catch (e) {
    console.error("[google-clic]", e);
    return NextResponse.json({ ok: true, cod: null });
  }
}
