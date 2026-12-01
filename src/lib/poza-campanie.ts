/**
 * 01.12.2026 — pozele campaniilor din retea mutate in depozitul R2
 * (`.../upload/vNNN/reteau-expres/r2/...`) nu mai exista pe Cloudinary (404).
 * Le servim prin proxy-ul unui ziar al retelei (`/poza/...`), unde merg.
 * Si numele firmei fara „(CUI ...)" sub poza.
 */
export function pozaCampanie(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/^https:\/\/res\.cloudinary\.com\/dghmoelly\/image\/upload\/(v\d+\/reteau-expres\/r2\/.+)$/);
  return m ? `https://botosaniexpres.ro/poza/c_limit,w_1200,q_auto,f_jpg/${m[1]}` : url;
}

export function firmaFaraCui(f: string | null | undefined): string {
  return (f || "").replace(/\s*\((?:CUI|CIF)[^)]*\)/gi, "").trim();
}
