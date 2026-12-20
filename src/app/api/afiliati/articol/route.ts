import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { afiliatDupaToken, numarArticolePartener, salveazaArticolPartener } from "@/lib/afiliati";
import { generatePartnerArticle } from "@/lib/ai";
import { SITE } from "@/data/site";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({ token: z.string().min(10).max(80), unghi: z.string().max(40).default("general") });

/** Câte articole poate genera un partener (fiecare costă câțiva bani de AI). */
const PE_ZI = Number(process.env.PARTENER_ARTICOLE_PE_ZI || 3);
const IN_TOTAL = Number(process.env.PARTENER_ARTICOLE_TOTAL || 30);

/**
 * 20.12.2026 — articol unic pentru partener, despre oferta de 500 de lei (lib/ai.ts:
 * doar faptele ofertei, cu gardă pe cifre și promisiuni). Linkul partenerului e pus
 * de noi, nu de model. Pornit doar cu PARTENER_ARTICOL_AI=1.
 */
export async function POST(req: NextRequest) {
  if (process.env.PARTENER_ARTICOL_AI !== "1") {
    return NextResponse.json({ ok: false, error: "Generarea de articole nu este pornită încă." }, { status: 503 });
  }
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false, error: "Date invalide" }, { status: 400 });
  const a = await afiliatDupaToken(p.data.token);
  if (!a) return NextResponse.json({ ok: false, error: "Cont inexistent" }, { status: 404 });

  const n = await numarArticolePartener(a.id);
  if (n.azi >= PE_ZI) {
    return NextResponse.json({ ok: false, error: `Puteți genera ${PE_ZI} articole pe zi. Reveniți mâine.` }, { status: 429 });
  }
  if (n.total >= IN_TOTAL) {
    return NextResponse.json({ ok: false, error: "Ați atins numărul maxim de articole generate. Scrieți-ne dacă mai aveți nevoie." }, { status: 429 });
  }
  try {
    const art = await generatePartnerArticle(p.data.unghi);
    const text = art.text.replace("[LINK]", `${SITE.url}/p/${a.cod}`);
    const salvat = await salveazaArticolPartener(a.id, art.titlu, text);
    return NextResponse.json({ ok: true, articol: { id: salvat.id, titlu: salvat.titlu, text: salvat.text } });
  } catch (e) {
    console.error("[afiliati/articol]", e);
    return NextResponse.json({ ok: false, error: "Nu am putut genera articolul acum. Încercați din nou peste câteva minute." }, { status: 502 });
  }
}
