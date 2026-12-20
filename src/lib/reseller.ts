import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * 20.12.2026 (owner: „fă să fie ok, să nu se calce pe picioare") — contul de
 * reseller (agenție care revinde). Pagina /parteneri promitea −25% până la −35%,
 * dar contul plătea prețul întreg. Acum:
 *
 * - agenția se înscrie pe /parteneri (CUI verificat la ANAF) și contul e activ
 *   pe loc (RESELLER_APROBARE_MANUALA=1 = intră „în așteptare" până îl pornește
 *   adminul);
 * - comenzile făcute LOGAT, din contul ei, primesc reducerea treptei lunii:
 *   1–3 comenzi −25%, 4–10 −30%, de la 11 −35%;
 * - treapta se aplică retroactiv: diferența pentru comenzile deja plătite în
 *   luna respectivă apare ca „bonus de volum" (în cont și în admin) și se
 *   returnează la final de lună;
 * - o comandă cu reducere de reseller NU aduce și comision de recomandare
 *   (vezi api/comanda/transfer și lib/afiliati.ts).
 *
 * Tabelul se creează singur, ca la „afiliat".
 */

export const TREPTE_RESELLER = [
  { deLa: 1, panaLa: 3, reducere: 25 },
  { deLa: 4, panaLa: 10, reducere: 30 },
  { deLa: 11, panaLa: null as number | null, reducere: 35 },
];

/** Reducerea (în procente) pentru a N-a comandă a lunii. */
export function treaptaReseller(nrComenzi: number): number {
  if (nrComenzi >= 11) return 35;
  if (nrComenzi >= 4) return 30;
  return 25;
}

/** Prețul cu reducere, în lei întregi. Reducere 0 / lipsă = prețul neschimbat. */
export function cuReducere(pretLei: number, reducere: number | null | undefined): number {
  const r = Number(reducere) || 0;
  if (r <= 0 || r >= 100) return pretLei;
  return Math.round((pretLei * (100 - r)) / 100);
}

export interface Reseller {
  id: number;
  email: string;
  nume: string;
  firma: string;
  cui: string;
  telefon: string;
  status: string;
  created_at: Date;
}

let gata: Promise<unknown> | null = null;
function asiguraTabel() {
  if (!gata) {
    gata = Promise.all([
      db.execute(sql`CREATE TABLE IF NOT EXISTS "reseller" (
        "id" serial PRIMARY KEY,
        "email" text NOT NULL UNIQUE,
        "nume" text NOT NULL,
        "firma" text NOT NULL,
        "cui" text NOT NULL,
        "telefon" text NOT NULL DEFAULT '',
        "status" text NOT NULL DEFAULT 'activ',
        "created_at" timestamp NOT NULL DEFAULT now()
      )`),
      db.execute(sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "reseller_discount" integer NOT NULL DEFAULT 0`),
    ]);
    gata.catch(() => (gata = null));
  }
  return gata;
}

function randuri<T>(r: unknown): T[] {
  return (r as { rows?: T[] }).rows ?? (r as T[]);
}

export async function resellerDupaEmail(email: string | null | undefined): Promise<Reseller | null> {
  const e = (email || "").trim().toLowerCase();
  if (!e) return null;
  await asiguraTabel();
  return randuri<Reseller>(await db.execute(sql`SELECT * FROM "reseller" WHERE "email" = ${e}`))[0] ?? null;
}

/** Doar conturile active primesc reducerea. */
export async function resellerActiv(email: string | null | undefined): Promise<Reseller | null> {
  const r = await resellerDupaEmail(email);
  return r && r.status === "activ" ? r : null;
}

export async function creeazaReseller(d: {
  email: string;
  nume: string;
  firma: string;
  cui: string;
  telefon: string;
}): Promise<{ reseller: Reseller; nou: boolean }> {
  await asiguraTabel();
  const email = d.email.trim().toLowerCase();
  const exista = await resellerDupaEmail(email);
  if (exista) return { reseller: exista, nou: false };
  const status = process.env.RESELLER_APROBARE_MANUALA === "1" ? "asteptare" : "activ";
  const r = randuri<Reseller>(
    await db.execute(sql`INSERT INTO "reseller" ("email", "nume", "firma", "cui", "telefon", "status")
      VALUES (${email}, ${d.nume.trim()}, ${d.firma.trim()}, ${d.cui.trim()}, ${d.telefon.trim()}, ${status})
      ON CONFLICT ("email") DO UPDATE SET "email" = EXCLUDED."email"
      RETURNING *`),
  );
  return { reseller: r[0], nou: true };
}

export async function seteazaStatusReseller(id: number, status: "activ" | "asteptare" | "oprit") {
  await asiguraTabel();
  await db.execute(sql`UPDATE "reseller" SET "status" = ${status} WHERE "id" = ${id}`);
}

export async function totiResellerii(): Promise<Reseller[]> {
  await asiguraTabel();
  return randuri<Reseller>(await db.execute(sql`SELECT * FROM "reseller" ORDER BY "created_at" DESC`));
}

/** Începutul lunii calendaristice (ora României) în care cade `data`. */
export function inceputLuna(data = new Date()): Date {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit" }).format(data);
  const [an, luna] = p.split("-").map(Number);
  // Miezul nopții la București = 21:00 sau 22:00 UTC în ziua dinainte; o oră în plus nu schimbă luna unei comenzi reale.
  return new Date(Date.UTC(an, luna - 1, 1, -3, 0, 0));
}

export interface ComandaReseller {
  id: string;
  createdAt: Date;
  packageId: string;
  isCasino: boolean;
  status: string;
  reducere: number;
}

/** Comenzile cu reducere de reseller ale unui cont, din luna dată (implicit luna curentă). */
export async function comenziResellerLuna(email: string, luna = new Date()): Promise<ComandaReseller[]> {
  await asiguraTabel();
  const start = inceputLuna(luna);
  const urm = inceputLuna(new Date(start.getTime() + 35 * 86400_000));
  const r = randuri<{ id: string; created_at: Date; package_id: string; is_casino: boolean; status: string; reseller_discount: number }>(
    await db.execute(sql`SELECT "id", "created_at", "package_id", "is_casino", "status", "reseller_discount"
      FROM "order_submission"
      WHERE lower("email") = ${email.trim().toLowerCase()} AND "reseller_discount" > 0
        AND "created_at" >= ${start.toISOString()} AND "created_at" < ${urm.toISOString()}
      ORDER BY "created_at" ASC`),
  );
  return r.map((x) => ({
    id: x.id,
    createdAt: x.created_at,
    packageId: x.package_id,
    isCasino: Boolean(x.is_casino),
    status: x.status,
    reducere: Number(x.reseller_discount) || 0,
  }));
}

const PLATITA = (s: string) => s === "paid" || s === "published";

/**
 * Reducerea pentru o comandă NOUĂ: treapta la care ajunge luna cu ea.
 * Se numără doar comenzile deja plătite — una neplătită nu urcă treapta.
 */
export async function reducereComandaNoua(email: string): Promise<number> {
  const luna = await comenziResellerLuna(email);
  return treaptaReseller(luna.filter((c) => PLATITA(c.status)).length + 1);
}

export interface SituatieLuna {
  platite: number;
  treapta: number;
  /** Lei de returnat: diferența dintre treapta atinsă și reducerea deja aplicată, pe comenzile plătite. */
  bonus: number;
}

/** `pretDeBaza` = prețul întreg al unei comenzi (îl dă apelantul, ca regula de preț să stea într-un singur loc). */
export function situatieLuna(comenzi: ComandaReseller[], pretDeBaza: (c: ComandaReseller) => number): SituatieLuna {
  const platite = comenzi.filter((c) => PLATITA(c.status));
  const treapta = treaptaReseller(platite.length);
  let bonus = 0;
  for (const c of platite) {
    if (c.reducere < treapta) bonus += cuReducere(pretDeBaza(c), c.reducere) - cuReducere(pretDeBaza(c), treapta);
  }
  return { platite: platite.length, treapta: platite.length ? treapta : 25, bonus };
}
