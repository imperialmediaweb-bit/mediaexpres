import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { comenziRetea, eVanzare } from "@/lib/comenzi-retea";
import { facturiStartco } from "@/lib/facturi-startco";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 12.12.2026 — lista clientilor care au PLATIT (e-mail + telefon), pentru
 * publicurile din reclame (Facebook Custom Audience / lookalike, TikTok,
 * Google Customer Match): reclama cauta oameni asemanatori cu clientii reali.
 * Doar pentru admin. ?format=csv descarca fisierul (email,phone).
 * Fara comenzile de test ale firmei proprii.
 */
const FARA = /legio|mediaexpres|mediaexpress|medialux|aionitoaie|test|example\.com/i;

function telefon(v: string | null): string {
  const d = (v || "").replace(/\D/g, "");
  if (d.startsWith("40") && d.length === 11) return d;
  if (d.startsWith("0") && d.length === 10) return "4" + d;
  if (d.startsWith("7") && d.length === 9) return "40" + d;
  return d.length >= 10 && d.length <= 15 ? d : "";
}

export async function GET(req: NextRequest) {
  if (!getSession() && verifyExtensionKey(req)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }
  const rows = (await db.execute(sql`
    SELECT lower(trim(email)) AS email, max(contact_phone) AS phone
    FROM order_submission
    WHERE status IN ('paid','published')
    GROUP BY lower(trim(email))
    UNION
    SELECT lower(trim(email)) AS email, NULL AS phone
    FROM "order" WHERE status = 'paid'
  `)) as unknown as { email: string; phone: string | null }[];

  // Si comenzile din Retea (toate ajung acolo: site, introduse direct, agentii).
  let dinRetea = 0;
  const peLuni: Record<string, { comenzi: number; lei: number }> = {};
  for (const c of (await comenziRetea()).filter(eVanzare)) {
    const l = c.creata_la.slice(0, 7);
    peLuni[l] = peLuni[l] || { comenzi: 0, lei: 0 };
    peLuni[l].comenzi++;
    peLuni[l].lei += c.pret;
  }
  for (const c of await comenziRetea()) {
    if (!c.email || !eVanzare(c)) continue;
    rows.push({ email: c.email, phone: c.telefon });
    dinRetea++;
  }

  const unic = new Map<string, string>();
  for (const r of rows) {
    if (!r.email || !r.email.includes("@") || FARA.test(r.email)) continue;
    const t = telefon(r.phone);
    if (!unic.has(r.email) || (t && !unic.get(r.email))) unic.set(r.email, t);
  }
  const lista = [...unic.entries()].map(([email, phone]) => ({ email, phone }));

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const csv = ["email,phone", ...lista.map((x) => `${x.email},${x.phone ? "+" + x.phone : ""}`)].join("\n") + "\n";
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="clienti-mediaexpres-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }
  return NextResponse.json({
    ok: true,
    total: lista.length,
    din_retea: dinRetea,
    vanzari_pe_luni: peLuni,
    // 12.12.2026 — clientii care au comandat de mai multe ori (dupa e-mail sau nume).
    clienti_repetati: Object.values(
      (await comenziRetea()).filter(eVanzare).reduce<Record<string, { firma: string; comenzi: number; lei: number; ultima: string }>>((acc, c) => {
        const k = c.email || c.client.trim().toLowerCase();
        acc[k] = acc[k] || { firma: c.client, comenzi: 0, lei: 0, ultima: "" };
        acc[k].comenzi++;
        acc[k].lei += c.pret;
        if (c.creata_la > acc[k].ultima) acc[k].ultima = c.creata_la.slice(0, 10);
        return acc;
      }, {}),
    )
      .filter((x) => x.comenzi > 1)
      .sort((a, b) => b.comenzi - a.comenzi),
    facturi_pe_luni: (await facturiStartco()).reduce<Record<string, { facturi: number; lei: number; incasat: number }>>((acc, f) => {
      const t = Number(f.total) || 0;
      if (t <= 0 || f.status === "Anulata") return acc;
      const l = String(f.dateEmitted || "").slice(0, 7);
      acc[l] = acc[l] || { facturi: 0, lei: 0, incasat: 0 };
      acc[l].facturi++;
      acc[l].lei += t;
      if (f.status === "Incasata") acc[l].incasat += t;
      return acc;
    }, {}),
    cu_telefon: lista.filter((x) => x.phone).length,
    clienti: lista,
  });
}
