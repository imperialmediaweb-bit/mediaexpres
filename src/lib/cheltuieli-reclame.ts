import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * 13.12.2026 — cheltuiala zilnică pe reclame (Facebook, Google, TikTok…), scrisă
 * zilnic de sarcina programată (care citește conturile de reclame) prin
 * POST /api/admin/cheltuieli. Serverul n-are acces direct la conturile de reclame.
 */
export interface RandCheltuiala {
  zi: string; // YYYY-MM-DD
  platforma: string; // facebook | google | tiktok
  campanie: string;
  lei: number;
  clicuri?: number;
  afisari?: number;
}

let gata: Promise<unknown> | null = null;
export function asiguraTabela() {
  if (!gata) {
    gata = db
      .execute(sql`CREATE TABLE IF NOT EXISTS "cheltuieli_reclame" (
        "zi" date NOT NULL,
        "platforma" text NOT NULL,
        "campanie" text NOT NULL,
        "lei" numeric NOT NULL DEFAULT 0,
        "clicuri" integer NOT NULL DEFAULT 0,
        "afisari" integer NOT NULL DEFAULT 0,
        "actualizat" timestamp NOT NULL DEFAULT now(),
        PRIMARY KEY ("zi","platforma","campanie")
      )`)
      .catch((e) => {
        gata = null;
        throw e;
      });
  }
  return gata;
}

export async function scrieCheltuieli(randuri: RandCheltuiala[]): Promise<number> {
  await asiguraTabela();
  let n = 0;
  for (const r of randuri) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.zi) || !r.platforma || !r.campanie) continue;
    await db.execute(sql`
      INSERT INTO "cheltuieli_reclame" ("zi","platforma","campanie","lei","clicuri","afisari")
      VALUES (${r.zi}::date, ${r.platforma.toLowerCase().slice(0, 30)}, ${r.campanie.slice(0, 200)}, ${Number(r.lei) || 0}, ${Math.round(Number(r.clicuri) || 0)}, ${Math.round(Number(r.afisari) || 0)})
      ON CONFLICT ("zi","platforma","campanie") DO UPDATE SET "lei" = EXCLUDED."lei", "clicuri" = EXCLUDED."clicuri", "afisari" = EXCLUDED."afisari", "actualizat" = now()`);
    n++;
  }
  return n;
}

export async function cheltuieliPeLuni(): Promise<{ luna: string; platforma: string; lei: number; clicuri: number }[]> {
  await asiguraTabela();
  const r = (await db.execute(sql`
    SELECT to_char("zi", 'YYYY-MM') AS luna, "platforma", SUM("lei")::float AS lei, SUM("clicuri")::int AS clicuri
    FROM "cheltuieli_reclame" GROUP BY 1, 2 ORDER BY 1 DESC, 2`)) as unknown as { luna: string; platforma: string; lei: number; clicuri: number }[];
  return r;
}

export async function cheltuieliPeCampanii(zile = 30): Promise<{ platforma: string; campanie: string; lei: number; clicuri: number }[]> {
  await asiguraTabela();
  return (await db.execute(sql`
    SELECT "platforma", "campanie", SUM("lei")::float AS lei, SUM("clicuri")::int AS clicuri
    FROM "cheltuieli_reclame" WHERE "zi" > now() - (${zile} || ' days')::interval
    GROUP BY 1, 2 HAVING SUM("lei") > 0 ORDER BY 3 DESC`)) as unknown as { platforma: string; campanie: string; lei: number; clicuri: number }[];
}
