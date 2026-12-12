import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { asiguraTabela } from "@/lib/google-clic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 12.12.2026 — vanzarile din reclama Google facute pe WhatsApp / OP, trimise
 * inapoi la Google Ads (conversii offline), ca PMax sa invete din ele.
 *
 *  - fara parametri: lista clicurilor (cod, e-mail, platit sau nu)
 *  - ?platit=G48213&lei=500   sau   ?platit=email@firma.ro&lei=500  → marcheaza vanzarea
 *  - ?anuleaza=G48213         → scoate marcajul
 *  - ?format=csv              → fisierul pentru Google Ads (Conversii → Incarcari),
 *                               doar vanzarile platite, clic din ultimele 90 de zile.
 *    &marcheaza=1 le noteaza ca incarcate (nu mai apar a doua oara).
 *
 * Numele conversiei din Google Ads: GOOGLE_CONVERSIE_OFFLINE (implicit „Vanzare offline").
 */
type Rand = {
  cod: string;
  gclid: string;
  clic_la: Date;
  creat: Date;
  email: string | null;
  platit_lei: number | null;
  platit_la: Date | null;
  incarcat_la: Date | null;
};

function oraRo(d: Date): string {
  // Google accepta „yyyy-mm-dd hh:mm:ss" cu fusul din antet (Europe/Bucharest).
  const p = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Bucharest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
  return p.replace("T", " ");
}

export async function GET(req: NextRequest) {
  if (!getSession() && verifyExtensionKey(req)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }
  await asiguraTabela();
  const q = req.nextUrl.searchParams;

  const platit = q.get("platit")?.trim().toLowerCase();
  if (platit) {
    const lei = Math.max(1, Math.min(100000, Math.round(Number(q.get("lei")) || 500)));
    const r = (await db.execute(sql`
      UPDATE "google_clic" SET "platit_lei" = ${lei}, "platit_la" = now()
      WHERE lower("cod") = ${platit} OR "email" = ${platit}
      RETURNING "cod", "email"`)) as unknown as { cod: string; email: string | null }[];
    if (!r.length) {
      return NextResponse.json({
        ok: false,
        error: "Nu am găsit niciun clic Google cu acest cod sau e-mail (omul n-a venit din reclama Google, sau a venit înainte de 12.12.2026).",
      }, { status: 404 });
    }
    return NextResponse.json({ ok: true, marcate: r, lei });
  }

  const anuleaza = q.get("anuleaza")?.trim().toLowerCase();
  if (anuleaza) {
    const r = (await db.execute(sql`
      UPDATE "google_clic" SET "platit_lei" = NULL, "platit_la" = NULL, "incarcat_la" = NULL
      WHERE lower("cod") = ${anuleaza} OR "email" = ${anuleaza} RETURNING "cod"`)) as unknown as { cod: string }[];
    return NextResponse.json({ ok: true, anulate: r.map((x) => x.cod) });
  }

  if (q.get("format") === "csv") {
    const toate = q.get("toate") === "1";
    const rows = (await db.execute(sql`
      SELECT * FROM "google_clic"
      WHERE "platit_la" IS NOT NULL AND "clic_la" > now() - interval '89 days'
        ${toate ? sql`` : sql`AND "incarcat_la" IS NULL`}
      ORDER BY "platit_la"`)) as unknown as Rand[];
    const nume = process.env.GOOGLE_CONVERSIE_OFFLINE || "Vanzare offline";
    const linii = [
      "Parameters:TimeZone=Europe/Bucharest",
      "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency",
      ...rows.map((r) => {
        // conversia nu poate fi inaintea clicului
        const t = new Date(Math.max(new Date(r.platit_la as Date).getTime(), new Date(r.clic_la).getTime() + 60000));
        return [r.gclid, nume, oraRo(t), String(r.platit_lei || 500), "RON"].join(",");
      }),
    ];
    if (q.get("marcheaza") === "1" && rows.length) {
      const coduri = rows.map((r) => r.cod);
      await db.execute(
        sql`UPDATE "google_clic" SET "incarcat_la" = now() WHERE "cod" IN (${sql.join(coduri.map((c) => sql`${c}`), sql`, `)})`,
      );
    }
    return new NextResponse(linii.join("\n") + "\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="conversii-google-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  const rows = (await db.execute(sql`
    SELECT "cod","clic_la","creat","email","platit_lei","platit_la","incarcat_la"
    FROM "google_clic" ORDER BY "creat" DESC LIMIT 200`)) as unknown as Omit<Rand, "gclid">[];
  return NextResponse.json({
    ok: true,
    total: rows.length,
    platite_neincarcate: rows.filter((r) => r.platit_la && !r.incarcat_la).length,
    clicuri: rows,
  });
}
