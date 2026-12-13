import { createSign } from "crypto";

/**
 * 13.12.2026 — date din Search Console (și GA4, dacă e setat GA4_PROPERTY_ID și
 * contul de serviciu are acces de cititor în Analytics) pentru panoul /admin/date.
 * Doar citire. Folosește aceeași cheie ca indexarea (GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON),
 * contul de serviciu fiind proprietar în Search Console pe mediaexpress.ro.
 */
const SITE_SC = process.env.SC_SITE_URL || "https://mediaexpress.ro/";

function b64(input: string | Buffer): string {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

let tokenCache: { t: string; exp: number } | null = null;

async function token(): Promise<string | null> {
  if (tokenCache && tokenCache.exp > Date.now() + 60_000) return tokenCache.t;
  const raw = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  let sa: { client_email: string; private_key: string };
  try {
    sa = JSON.parse(raw);
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const s = createSign("RSA-SHA256");
  s.update(`${head}.${body}`);
  s.end();
  const jwt = `${head}.${body}.${b64(s.sign(sa.private_key))}`;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r?.ok) return null;
  const j = (await r.json()) as { access_token?: string; expires_in?: number };
  if (!j.access_token) return null;
  tokenCache = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return j.access_token;
}

function zi(offset: number): string {
  return new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
}

export interface RandSC {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

/** Search Console: rânduri pe dimensiuni (query, page, date…), ultimele `zile` zile (fără ultimele 2, încă incomplete). */
export async function searchConsole(dimensiuni: string[], zile = 28, rowLimit = 50): Promise<RandSC[] | null> {
  const t = await token();
  if (!t) return null;
  const r = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE_SC)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: zi(zile + 2), endDate: zi(2), dimensions: dimensiuni, rowLimit }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    },
  ).catch(() => null);
  if (!r?.ok) {
    console.error("[google-date] search console", r?.status, r ? await r.text().catch(() => "") : "");
    return null;
  }
  const j = (await r.json()) as { rows?: RandSC[] };
  return j.rows || [];
}

/** GA4: sesiuni pe sursă/mediu, ultimele `zile` zile. Null dacă GA4_PROPERTY_ID lipsește sau nu avem acces. */
export async function ga4Surse(zile = 28): Promise<{ sursa: string; sesiuni: number; conversii: number }[] | null> {
  const prop = process.env.GA4_PROPERTY_ID;
  const t = await token();
  if (!prop || !t) return null;
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${prop}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: `${zile}daysAgo`, endDate: "today" }],
      dimensions: [{ name: "sessionSourceMedium" }],
      metrics: [{ name: "sessions" }, { name: "keyEvents" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 25,
    }),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  }).catch(() => null);
  if (!r?.ok) return null;
  const j = (await r.json()) as { rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[] };
  return (j.rows || []).map((x) => ({
    sursa: x.dimensionValues[0].value,
    sesiuni: Number(x.metricValues[0].value) || 0,
    conversii: Number(x.metricValues[1].value) || 0,
  }));
}

/** Sitemap-urile din Search Console: câte adrese trimise și câte indexate. */
export async function sitemapuri(): Promise<{ cale: string; trimise: number; indexate: number; erori: number; ultima: string }[] | null> {
  const t = await token();
  if (!t) return null;
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE_SC)}/sitemaps`, {
    headers: { Authorization: `Bearer ${t}` },
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  }).catch(() => null);
  if (!r?.ok) return null;
  const j = (await r.json()) as {
    sitemap?: { path: string; lastDownloaded?: string; errors?: string; contents?: { submitted?: string; indexed?: string }[] }[];
  };
  return (j.sitemap || []).map((s) => ({
    cale: s.path,
    trimise: (s.contents || []).reduce((a, c) => a + (Number(c.submitted) || 0), 0),
    indexate: (s.contents || []).reduce((a, c) => a + (Number(c.indexed) || 0), 0),
    erori: Number(s.errors) || 0,
    ultima: s.lastDownloaded || "",
  }));
}
