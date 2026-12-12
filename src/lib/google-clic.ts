import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * 12.12.2026 — vanzarile din Google care NU trec prin plata cu cardul
 * (WhatsApp, OP) ajung si ele la Google Ads, ca reclama sa invete din toate
 * vanzarile, nu doar din cele cu cardul.
 *
 * Google cere codul clicului (gclid). Browserul il retine 90 de zile in
 * cookie-ul `me_gclid` (SourceCapture). Cand omul deschide WhatsApp, primeste
 * un cod scurt (ex. G48213) in mesajul pre-scris; cand comanda prin OP, codul
 * se leaga de e-mailul lui. Proprietarul marcheaza „platit" (dupa cod sau
 * e-mail), iar /api/admin/conversii-google?format=csv da fisierul de urcat in
 * Google Ads (Conversii → Incarcari).
 */

export const GCLID_COOKIE = "me_gclid";

/** gclid-ul e doar litere, cifre, - si _. Orice altceva = ignorat. */
export function gclidValid(v: string | null | undefined): string | null {
  if (!v || v.length < 10 || v.length > 250 || !/^[A-Za-z0-9_-]+$/.test(v)) return null;
  return v;
}

/** Cookie-ul are forma `<gclid>.<secunde>`. */
export function parseazaGclidCookie(v: string | null | undefined): { gclid: string; clicLa: Date } | null {
  if (!v) return null;
  let raw = v;
  try {
    raw = decodeURIComponent(v);
  } catch {
    /* ramane */
  }
  const i = raw.lastIndexOf(".");
  if (i < 1) return null;
  const gclid = gclidValid(raw.slice(0, i));
  const sec = Number(raw.slice(i + 1));
  if (!gclid || !Number.isFinite(sec) || sec < 1.6e9) return null;
  return { gclid, clicLa: new Date(sec * 1000) };
}

export function gclidDinCerere(req: Request): { gclid: string; clicLa: Date } | null {
  const h = req.headers.get("cookie") || "";
  const m = h.match(new RegExp(`(?:^|;\\s*)${GCLID_COOKIE}=([^;]*)`));
  return m ? parseazaGclidCookie(m[1]) : null;
}

let gata: Promise<unknown> | null = null;
export function asiguraTabela() {
  if (!gata) {
    gata = db.execute(sql`CREATE TABLE IF NOT EXISTS "google_clic" (
      "cod" text PRIMARY KEY,
      "gclid" text NOT NULL UNIQUE,
      "clic_la" timestamp NOT NULL,
      "creat" timestamp NOT NULL DEFAULT now(),
      "email" text,
      "platit_lei" integer,
      "platit_la" timestamp,
      "incarcat_la" timestamp
    )`).catch((e) => {
      gata = null;
      throw e;
    });
  }
  return gata;
}

function codNou(): string {
  return "G" + String(10000 + Math.floor(Math.random() * 90000));
}

/** Codul scurt al clicului; acelasi clic = acelasi cod. */
export async function codPentruClic(gclid: string, clicLa: Date, email?: string | null): Promise<string> {
  await asiguraTabela();
  const e = email ? email.trim().toLowerCase().slice(0, 200) : null;
  for (let i = 0; i < 5; i++) {
    const r = await db.execute(sql`
      INSERT INTO "google_clic" ("cod","gclid","clic_la","email") VALUES (${codNou()}, ${gclid}, ${clicLa.toISOString()}::timestamptz, ${e})
      ON CONFLICT ("gclid") DO UPDATE SET "email" = COALESCE(EXCLUDED."email", "google_clic"."email")
      RETURNING "cod"`).catch((err: unknown) => {
      // cod scurt deja folosit de alt clic: incercam alt cod
      if (String((err as { code?: string })?.code) === "23505") return null;
      throw err;
    });
    const rows = (r as unknown as { rows?: { cod: string }[] })?.rows ?? (r as unknown as { cod: string }[]);
    const cod = Array.isArray(rows) ? rows[0]?.cod : undefined;
    if (cod) return cod;
  }
  throw new Error("Nu am putut genera codul clicului");
}

/** La comanda prin OP / formular: leaga clicul de e-mail. Nu arunca niciodata. */
export async function legaClicDeComanda(req: Request, email: string | null | undefined): Promise<void> {
  try {
    const c = gclidDinCerere(req);
    if (c && email) await codPentruClic(c.gclid, c.clicLa, email);
  } catch (e) {
    console.error("[google-clic] legare comanda:", e);
  }
}

/** Vanzare confirmata (OP, comanda din admin): clicul Google al acestui e-mail devine conversie. Nu arunca. */
export async function marcheazaPlatitDupaEmail(email: string | null | undefined, lei: number): Promise<void> {
  if (!email) return;
  try {
    await asiguraTabela();
    await db.execute(sql`
      UPDATE "google_clic" SET "platit_lei" = ${Math.round(lei)}, "platit_la" = now()
      WHERE "email" = ${email.trim().toLowerCase()} AND "platit_la" IS NULL`);
  } catch (e) {
    console.error("[google-clic] marcare platit:", e);
  }
}
