/** 28.12.2026 — cifrele live ale rețelei (contorul propriu al ziarelor, fără roboți). Fără date = null, nu inventăm. */
const URL_LIVE = process.env.RETEA_LIVE_URL || "https://reteau-expres-production.up.railway.app/api/public/live";

export type Live = { cititori_30min: number; citiri_24h: number; cititori_24h: number; minute: number[] };

export async function getLive(): Promise<Live | null> {
  try {
    const r = await fetch(URL_LIVE, {
      next: { revalidate: 45 },
      headers: { "User-Agent": "MediaExpres-Statistici/1.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return null;
    const d = (await r.json()) as Live & { ok: boolean };
    if (!d.ok || !d.citiri_24h || !Array.isArray(d.minute)) return null;
    return { cititori_30min: d.cititori_30min, citiri_24h: d.citiri_24h, cititori_24h: d.cititori_24h, minute: d.minute };
  } catch {
    return null;
  }
}

/** Vizualizările pe Facebook ale tuturor paginilor, ultimele 28 de zile (cronul rețelei). */
export async function vizualizariFb(): Promise<number | null> {
  try {
    const r = await fetch(`${process.env.RETEA_URL || "https://botosaniexpres.ro"}/api/public/cifre`, { next: { revalidate: 3600 } });
    if (!r.ok) return null;
    const d = (await r.json()) as { pagini?: number; reach_30z?: number | string | null };
    const n = Number(d.reach_30z);
    return d.pagini && d.pagini <= 55 && n > 0 ? n : null;
  } catch {
    return null;
  }
}
