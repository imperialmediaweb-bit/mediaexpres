import { RETEA_URL } from "@/lib/retea";

/**
 * 12.12.2026 — toate comenzile din Rețeaua Expres (acolo ajung toate: cele de
 * pe site, cele introduse direct, agentiile), citite cu RETEA_KEY. Doar citire.
 * Cache 5 minute.
 */
export interface ComandaRetea {
  id: number;
  client: string;
  email: string | null;
  telefon: string | null;
  pachet: string | null;
  pret: number;
  platit: boolean;
  stare: string;
  creata_la: string;
  articole_live: number;
}

let cache: { cand: number; date: ComandaRetea[] } | null = null;

export async function comenziRetea(): Promise<ComandaRetea[]> {
  const key = process.env.RETEA_KEY;
  if (!key) return [];
  if (cache && Date.now() - cache.cand < 5 * 60_000) return cache.date;
  try {
    const res = await fetch(`${RETEA_URL}/api/admin/comenzi?limita=5000&key=${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const j = (await res.json()) as { comenzi?: Record<string, unknown>[] };
    const date: ComandaRetea[] = (j.comenzi || []).map((c) => ({
      id: Number(c.id),
      client: String(c.client || "—"),
      email: c.email ? String(c.email).trim().toLowerCase() : null,
      telefon: c.telefon ? String(c.telefon) : null,
      pachet: c.pachet ? String(c.pachet) : null,
      // fara pret trecut in Retea = oferta standard de 500 lei (proprietarul, 12.12.2026)
      pret: Number(c.pret) || 500,
      platit: c.platit === true,
      stare: String(c.stare || ""),
      creata_la: String(c.creata_la || ""),
      articole_live: Number(c.articole_live) || 0,
    }));
    cache = { cand: Date.now(), date };
    return date;
  } catch (e) {
    console.error("[comenzi-retea]", e);
    return cache?.date || [];
  }
}

/** Comanda care s-a vandut: platita sau cu articole aparute. Fara testele firmei proprii. */
export function eVanzare(c: ComandaRetea): boolean {
  if (/legio|medialux|mediaexpres|test/i.test(`${c.client} ${c.email || ""}`)) return false;
  return c.platit || c.articole_live > 0 || c.stare === "publicata";
}
