import { randomBytes } from "crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { findPackageById } from "@/data/packages";

/**
 * 31.10.2026 — programul de recomandari: freelanceri, bloggeri, vloggeri,
 * agentii — doar cu PFA sau firma, ca sa poata factura comisionul.
 *
 * Partenerul primeste un link (/p/<cod>) care duce la oferta cu
 * utm_source=partener&utm_campaign=<cod>. Sistemul de surse (lib/sursa.ts)
 * retine asta 90 de zile si o scrie pe comanda, deci nu e nevoie de nicio
 * coloana noua pe comenzi: o comanda e a partenerului daca sursa ei e
 * `partener|afiliat|<cod>` (din 13.11.2026 poate urma `|/pagina-de-intrare`, vezi lib/sursa.ts).
 *
 * Comisionul: 100 de lei pentru fiecare comanda PLATITA. Se plateste lunar,
 * pe factura partenerului, doar din banii deja incasati.
 *
 * 20.12.2026 (owner: „e mult 150") — bonusul de 150 de lei la primul client a
 * fost scos: partenerii noi primesc 100 de lei la fiecare client. Cei inscrisi
 * inainte de schimbare (20.12.2026, ora 12) pastreaza cei 150 de lei promisi la
 * primul lor client (comisionPrimulClient).
 *
 * Tabelul se creeaza singur, ca la comanda_inceputa.
 */

export const COMISION_LEI = 100;
/** 02.11.2026 — bonusul vechi la primul client; din 20.12.2026 doar pentru partenerii inscrisi pana atunci. */
export const COMISION_PRIMUL_LEI = 150;
/**
 * Momentul schimbarii (20.12.2026, 12:00 ora Romaniei): cine s-a inscris pana aici a vazut
 * „150 lei la primul client" si pastreaza bonusul; cine s-a inscris dupa a vazut deja 100 lei.
 */
const BONUS_VECHI_PANA_LA = new Date("2026-12-20T10:00:00Z");

/**
 * 20.12.2026 (owner „hai") — comenzile mai mici decat oferta intreaga (un ziar, cateva ziare)
 * aduc un procent, nu suma fixa: altfel la un articol de 150 de lei plecau 100 la partener.
 */
export const COMANDA_INTREAGA_LEI = 500;
export const COMISION_PROCENT_MIC = 20;

/** Comisionul pentru o comanda platita de `sumaLei`; `intreg` = cat ia la o comanda intreaga (100 sau 150). */
export function comisionPentru(sumaLei: number, intreg: number = COMISION_LEI): number {
  if (sumaLei >= COMANDA_INTREAGA_LEI) return intreg;
  return Math.min(COMISION_LEI, Math.round((Math.max(0, sumaLei) * COMISION_PROCENT_MIC) / 100));
}

/** Cat primeste partenerul pentru PRIMUL lui client platit. */
export function comisionPrimulClient(a: { created_at: Date | string }): number {
  return new Date(a.created_at).getTime() < BONUS_VECHI_PANA_LA.getTime() ? COMISION_PRIMUL_LEI : COMISION_LEI;
}

export interface Afiliat {
  id: number;
  cod: string;
  nume: string;
  firma: string;
  cui: string;
  iban: string;
  email: string;
  telefon: string;
  token: string;
  clickuri: number;
  created_at: Date;
  /** 13.11.2026: "firma" (PFA/firma, bani pe factura) sau "persoana" (vouchere). */
  tip: string;
  /** 20.12.2026: magazinul ales pentru vouchere (lib/afiliati-magazine.ts); la firme nu conteaza. */
  magazin: string;
  /** 20.12.2026: cand a cerut plata si pentru ce suma; null = nu are o cerere in lucru. */
  cerere_plata_la: Date | null;
  cerere_plata_suma: number | null;
}

let gata: Promise<unknown> | null = null;
function asiguraTabel() {
  if (!gata) {
    gata = db.execute(sql`CREATE TABLE IF NOT EXISTS "afiliat" (
      "id" serial PRIMARY KEY,
      "cod" text NOT NULL UNIQUE,
      "nume" text NOT NULL,
      "firma" text NOT NULL,
      "cui" text NOT NULL,
      "iban" text NOT NULL,
      "email" text NOT NULL UNIQUE,
      "telefon" text NOT NULL,
      "token" text NOT NULL UNIQUE,
      "clickuri" integer NOT NULL DEFAULT 0,
      "created_at" timestamp NOT NULL DEFAULT now()
    )`);
    gata = gata.then(() =>
      Promise.all([
        db.execute(sql`ALTER TABLE "afiliat" ADD COLUMN IF NOT EXISTS "tip" text NOT NULL DEFAULT 'firma'`),
        db.execute(sql`ALTER TABLE "afiliat" ADD COLUMN IF NOT EXISTS "magazin" text NOT NULL DEFAULT 'emag'`),
        db.execute(sql`ALTER TABLE "afiliat" ADD COLUMN IF NOT EXISTS "cerere_plata_la" timestamp, ADD COLUMN IF NOT EXISTS "cerere_plata_suma" integer`),
        db.execute(sql`CREATE TABLE IF NOT EXISTS "afiliat_voucher" (
          "id" serial PRIMARY KEY,
          "afiliat_id" integer NOT NULL,
          "suma" integer NOT NULL,
          "cod" text NOT NULL,
          "nota" text,
          "trimis_la" timestamp NOT NULL DEFAULT now()
        )`),
      ]),
    );
    gata.catch(() => (gata = null));
  }
  return gata;
}

function randuri<T>(r: unknown): T[] {
  return (r as { rows?: T[] }).rows ?? (r as T[]);
}

/** „Ion Popescu” -> „ion-popescu-k3”. Doar caractere pe care sursa le pastreaza. */
function codDin(nume: string): string {
  const baza = nume
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return `${baza || "partener"}-${randomBytes(2).toString("hex")}`;
}

export async function creeazaAfiliat(d: {
  nume: string;
  firma: string;
  cui: string;
  iban: string;
  email: string;
  telefon: string;
  tip?: "firma" | "persoana";
  magazin?: string;
}): Promise<{ ok: true; afiliat: Afiliat } | { ok: false; eroare: string }> {
  await asiguraTabel();
  const email = d.email.trim().toLowerCase();
  const exista = randuri<Afiliat>(await db.execute(sql`SELECT * FROM "afiliat" WHERE "email" = ${email}`));
  if (exista.length) return { ok: false, eroare: "Există deja un partener cu acest email." };
  const token = randomBytes(24).toString("base64url");
  const r = randuri<Afiliat>(
    await db.execute(sql`INSERT INTO "afiliat" ("cod", "nume", "firma", "cui", "iban", "email", "telefon", "token", "tip", "magazin")
      VALUES (${codDin(d.nume)}, ${d.nume.trim()}, ${d.firma.trim()}, ${d.cui.trim()}, ${d.iban.replace(/\s+/g, "").toUpperCase()}, ${email}, ${d.telefon.trim()}, ${token}, ${d.tip || "firma"}, ${d.magazin || "emag"})
      RETURNING *`),
  );
  return { ok: true, afiliat: r[0] };
}

export async function afiliatDupaToken(token: string): Promise<Afiliat | null> {
  await asiguraTabel();
  return randuri<Afiliat>(await db.execute(sql`SELECT * FROM "afiliat" WHERE "token" = ${token}`))[0] ?? null;
}

/** Codul de recomandare, cum îl scrie un om: fără spații, fără majuscule, fără „/p/" în față. */
export function curataCodPartener(v: string | null | undefined): string {
  return (v || "")
    .trim()
    .toLowerCase()
    .replace(/^.*\/p\//, "")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40);
}

/** Partenerul după codul lui (fără să numere un clic). */
export async function afiliatDupaCod(cod: string): Promise<Afiliat | null> {
  const c = curataCodPartener(cod);
  if (c.length < 3) return null;
  await asiguraTabel();
  return randuri<Afiliat>(await db.execute(sql`SELECT * FROM "afiliat" WHERE "cod" = ${c}`))[0] ?? null;
}

/** Numara clickul si intoarce partenerul; null daca linkul nu exista. */
export async function clickAfiliat(cod: string): Promise<Afiliat | null> {
  await asiguraTabel();
  return (
    randuri<Afiliat>(
      await db.execute(sql`UPDATE "afiliat" SET "clickuri" = "clickuri" + 1 WHERE "cod" = ${cod} RETURNING *`),
    )[0] ?? null
  );
}

export interface ComandaAfiliat {
  data: Date;
  pachet: string;
  sumaLei: number;
  platita: boolean;
  /** Comisionul pentru comanda asta: 0 pana e platita, apoi 100 (150 la prima, doar la partenerii vechi). */
  comision: number;
}

/**
 * Comenzile aduse de partener: cardul (tabelul order, platite) si transferul
 * (order_submission prin OP). Fara datele clientului — partenerul vede doar
 * ca a venit o comanda, nu cine e.
 */
export async function comenziAfiliat(cod: string, primulLei: number = COMISION_LEI): Promise<ComandaAfiliat[]> {
  const sursa = `partener|afiliat|${cod}`;
  const card = randuri<{ created_at: Date; package_id: string; amount: number }>(
    await db.execute(sql`SELECT "created_at", "package_id", "amount" FROM "order"
      WHERE ("source" = ${sursa} OR "source" LIKE ${sursa + "|%"}) AND "status" = 'paid'`),
  );
  const op = randuri<{ created_at: Date; package_id: string; status: string }>(
    await db.execute(sql`SELECT "created_at", "package_id", "status" FROM "order_submission"
      WHERE ("source" = ${sursa} OR "source" LIKE ${sursa + "|%"}) AND "payment_method" = 'op'`),
  );
  const toate: ComandaAfiliat[] = [
    ...card.map((c) => ({
      data: c.created_at,
      pachet: findPackageById(c.package_id)?.name || (c.package_id === "alacarte" ? "Ziare la alegere" : c.package_id),
      sumaLei: Math.round(Number(c.amount) / 100),
      platita: true,
      comision: 0,
    })),
    ...op.map((o) => ({
      data: o.created_at,
      pachet: findPackageById(o.package_id)?.name || o.package_id,
      sumaLei: findPackageById(o.package_id)?.price ?? 0,
      platita: o.status === "paid" || o.status === "published",
      comision: 0,
    })),
  ];
  // Prima comanda platita, in ordinea in care au venit, primeste suma pentru primul client.
  const cronologic = [...toate].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
  // Bonusul de prim client (doar la partenerii vechi) se da la prima comanda INTREAGA platita.
  let primaGasita = false;
  for (const c of cronologic) {
    if (!c.platita) continue;
    const intreaga = c.sumaLei >= COMANDA_INTREAGA_LEI;
    c.comision = comisionPentru(c.sumaLei, intreaga && !primaGasita ? primulLei : COMISION_LEI);
    if (intreaga) primaGasita = true;
  }
  return toate.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
}

/* ------------------------------------------------------------------ */
/* 13.11.2026 — vouchere eMAG pentru partenerii persoane fizice.        */
/* Proprietarul cumpara cardurile cadou de pe eMAG (pe firma, cu        */
/* factura) si trimite codul din admin; aici doar tinem socoteala.      */
/* ------------------------------------------------------------------ */

export interface VoucherTrimis {
  id: number;
  afiliat_id: number;
  suma: number;
  cod: string;
  nota: string | null;
  trimis_la: Date;
}

export async function voucherePartener(afiliatId: number): Promise<VoucherTrimis[]> {
  await asiguraTabel();
  return randuri<VoucherTrimis>(
    await db.execute(sql`SELECT * FROM "afiliat_voucher" WHERE "afiliat_id" = ${afiliatId} ORDER BY "trimis_la" DESC`),
  );
}

export interface SituatiePartener {
  afiliat: Afiliat;
  clienti: number;
  castigat: number;
  trimis: number;
  deTrimis: number;
}

/** Toti partenerii, cu cat au castigat, cat li s-a dat si cat mai e de dat. */
export async function situatieParteneri(): Promise<SituatiePartener[]> {
  await asiguraTabel();
  const toti = randuri<Afiliat>(await db.execute(sql`SELECT * FROM "afiliat" ORDER BY "created_at" DESC`));
  const out: SituatiePartener[] = [];
  for (const a of toti) {
    const comenzi = await comenziAfiliat(a.cod, comisionPrimulClient(a));
    const castigat = comenzi.reduce((s, c) => s + c.comision, 0);
    const trimis = (await voucherePartener(a.id)).reduce((s, v) => s + v.suma, 0);
    out.push({ afiliat: a, clienti: comenzi.filter((c) => c.platita).length, castigat, trimis, deTrimis: Math.max(0, castigat - trimis) });
  }
  return out;
}

export async function afiliatDupaId(id: number): Promise<Afiliat | null> {
  await asiguraTabel();
  return randuri<Afiliat>(await db.execute(sql`SELECT * FROM "afiliat" WHERE "id" = ${id}`))[0] ?? null;
}

/** Codul sub care se ține minte, în „afiliat_voucher", suma folosită de partener la o comandă a lui. */
export const COD_CREDIT_COMANDA = "CREDIT-COMANDA";

/**
 * 20.12.2026 — partenerul își folosește câștigul ca reducere la o comandă.
 * Scade suma din ce are de primit, dar doar dacă încă o are: verificarea și
 * scrierea sunt o singură instrucțiune, ca două apăsări rapide să nu cheltuie
 * aceeași sumă de două ori.
 */
export async function rezervaCredit(
  afiliatId: number,
  suma: number,
  castigat: number,
): Promise<{ ok: boolean; disponibil: number }> {
  await asiguraTabel();
  const r = randuri<{ id: number }>(
    await db.execute(sql`INSERT INTO "afiliat_voucher" ("afiliat_id", "suma", "cod", "nota")
      SELECT ${afiliatId}, ${suma}, ${COD_CREDIT_COMANDA}, 'folosit de partener la o comandă'
      WHERE (SELECT COALESCE(SUM("suma"), 0) FROM "afiliat_voucher" WHERE "afiliat_id" = ${afiliatId}) + ${suma} <= ${castigat}
      RETURNING "id"`),
  );
  const dat = (await voucherePartener(afiliatId)).reduce((s, v) => s + v.suma, 0);
  return { ok: r.length > 0, disponibil: Math.max(0, castigat - dat) };
}

/**
 * Cererea de plată a partenerului. Întoarce false dacă avea deja una în lucru
 * (două apăsări nu trimit două emailuri).
 */
export async function inregistreazaCererePlata(afiliatId: number, suma: number): Promise<boolean> {
  await asiguraTabel();
  const r = randuri<{ id: number }>(
    await db.execute(sql`UPDATE "afiliat" SET "cerere_plata_la" = now(), "cerere_plata_suma" = ${suma}
      WHERE "id" = ${afiliatId} AND "cerere_plata_la" IS NULL RETURNING "id"`),
  );
  return r.length > 0;
}

/** Cererea se închide când plata a fost făcută (voucher trimis sau factură plătită). */
export async function inchideCererePlata(afiliatId: number) {
  await asiguraTabel();
  await db.execute(sql`UPDATE "afiliat" SET "cerere_plata_la" = NULL, "cerere_plata_suma" = NULL WHERE "id" = ${afiliatId}`);
}

export async function inregistreazaVoucher(afiliatId: number, suma: number, cod: string, nota?: string) {
  await asiguraTabel();
  return randuri<VoucherTrimis>(
    await db.execute(sql`INSERT INTO "afiliat_voucher" ("afiliat_id", "suma", "cod", "nota")
      VALUES (${afiliatId}, ${suma}, ${cod}, ${nota || null}) RETURNING *`),
  )[0];
}

/* ------------------------------------------------------------------ */
/* 20.12.2026 — articolele unice generate pentru fiecare partener       */
/* (api/afiliati/articol). Se păstrează, ca partenerul să le regăsească */
/* și ca limita pe zi să poată fi numărată.                             */
/* ------------------------------------------------------------------ */

export interface ArticolPartener {
  id: number;
  afiliat_id: number;
  titlu: string;
  text: string;
  created_at: Date;
}

let gataArticole: Promise<unknown> | null = null;
function asiguraArticole() {
  if (!gataArticole) {
    gataArticole = db.execute(sql`CREATE TABLE IF NOT EXISTS "afiliat_articol" (
      "id" serial PRIMARY KEY,
      "afiliat_id" integer NOT NULL,
      "titlu" text NOT NULL,
      "text" text NOT NULL,
      "created_at" timestamp NOT NULL DEFAULT now()
    )`);
    gataArticole.catch(() => (gataArticole = null));
  }
  return gataArticole;
}

export async function articolePartener(afiliatId: number): Promise<ArticolPartener[]> {
  await asiguraArticole();
  return randuri<ArticolPartener>(
    await db.execute(sql`SELECT * FROM "afiliat_articol" WHERE "afiliat_id" = ${afiliatId} ORDER BY "created_at" DESC LIMIT 30`),
  );
}

/** Câte articole a generat partenerul în ultimele 24 de ore și în total. */
export async function numarArticolePartener(afiliatId: number): Promise<{ azi: number; total: number }> {
  await asiguraArticole();
  const r = randuri<{ azi: string; total: string }>(
    await db.execute(sql`SELECT COUNT(*) FILTER (WHERE "created_at" > now() - interval '24 hours') AS azi, COUNT(*) AS total
      FROM "afiliat_articol" WHERE "afiliat_id" = ${afiliatId}`),
  )[0];
  return { azi: Number(r?.azi || 0), total: Number(r?.total || 0) };
}

export async function salveazaArticolPartener(afiliatId: number, titlu: string, text: string): Promise<ArticolPartener> {
  await asiguraArticole();
  return randuri<ArticolPartener>(
    await db.execute(sql`INSERT INTO "afiliat_articol" ("afiliat_id", "titlu", "text") VALUES (${afiliatId}, ${titlu}, ${text}) RETURNING *`),
  )[0];
}

/** Șterge un partener doar dacă nu a adus nicio comandă și nu a primit / folosit nimic. */
export async function stergeAfiliatFaraActivitate(id: number): Promise<{ ok: true } | { ok: false; eroare: string }> {
  const a = Number.isFinite(id) ? await afiliatDupaId(id) : null;
  if (!a) return { ok: false, eroare: "Partenerul nu există" };
  if ((await comenziAfiliat(a.cod)).length > 0) return { ok: false, eroare: "Are comenzi aduse — nu se șterge" };
  if ((await voucherePartener(a.id)).length > 0) return { ok: false, eroare: "Are vouchere sau credit folosit — nu se șterge" };
  await db.execute(sql`DELETE FROM "afiliat_articol" WHERE "afiliat_id" = ${a.id}`).catch(() => null);
  await db.execute(sql`DELETE FROM "afiliat" WHERE "id" = ${a.id}`);
  return { ok: true };
}
