import { NextRequest, NextResponse } from "next/server";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { situatieParteneri } from "@/lib/afiliati";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 20.12.2026 (owner: „la parteneri s-a înscris cineva?") — partenerii, DOAR CITIRE,
 * cu aceeași cheie ca extensia (X-Api-Key), ca la /api/extension/comenzi.
 * Fără e-mailuri, telefoane, tokenuri sau IBAN: doar data, numele, tipul, clicurile și banii.
 */
export async function GET(req: NextRequest) {
  const eroare = verifyExtensionKey(req);
  if (eroare) return eroare;
  const toti = await situatieParteneri();
  const parteneri = toti.map((p) => {
    const a = p.afiliat as unknown as Record<string, unknown>;
    return {
      creat: a.created_at,
      nume: a.nume,
      firma: a.firma ?? null,
      tip: a.tip ?? null,
      clicuri: a.clickuri ?? null,
      clienti: p.clienti,
      castigat: p.castigat,
      deTrimis: p.deTrimis,
    };
  });
  return NextResponse.json({ ok: true, total: parteneri.length, parteneri });
}
