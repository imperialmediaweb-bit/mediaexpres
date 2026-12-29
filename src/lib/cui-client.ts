import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * 29.12.2026 (proprietarul: „păstrezi datele pentru facturarea automată") — CUI-ul
 * pe care se facturează un client cu abonament, ales de om când comanda lui nu
 * are CUI. Îl folosește webhook-ul Stripe la fiecare reînnoire lunară.
 */
let gata: Promise<unknown> | null = null;
function asiguraTabel() {
  if (!gata) {
    gata = db.execute(sql`CREATE TABLE IF NOT EXISTS "cui_client" (
      "email" text PRIMARY KEY,
      "cui" text NOT NULL,
      "salvat_la" timestamp NOT NULL DEFAULT now()
    )`);
    gata.catch(() => (gata = null));
  }
  return gata;
}

export async function salveazaCuiClient(email: string, cui: string) {
  await asiguraTabel();
  await db.execute(sql`INSERT INTO "cui_client" ("email", "cui") VALUES (${email.trim().toLowerCase()}, ${cui})
    ON CONFLICT ("email") DO UPDATE SET "cui" = EXCLUDED."cui", "salvat_la" = now()`);
}

export async function cuiClient(email: string): Promise<string | null> {
  try {
    await asiguraTabel();
    const r = await db.execute(sql`SELECT "cui" FROM "cui_client" WHERE "email" = ${email.trim().toLowerCase()} LIMIT 1`);
    type Rand = { cui: string };
    const randuri = (r as unknown as { rows?: Rand[] }).rows ?? (r as unknown as Rand[]);
    return randuri[0]?.cui ?? null;
  } catch {
    return null;
  }
}
