import type { ZodError } from "zod";

/**
 * 10.12.2026 — un client a primit doar „ai depășit limita" și nu știa CE a
 * depășit. Mesajele zod implicite sunt în engleză și fără numele câmpului.
 * Aici le spunem omului exact: ce câmp, cât a pus, cât se poate.
 */
const NUME: Record<string, string> = {
  title: "Titlul",
  body: "Textul articolului",
  articleBody: "Textul articolului",
  articleTitle: "Titlul",
  linkNotes: "Linkurile",
  images: "Pozele",
  companyName: "Numele firmei",
  siteUrl: "Site-ul",
  brief: "Descrierea",
  articleTopic: "Descrierea",
  metaDescription: "Descrierea scurtă",
  keywords: "Cuvintele-cheie",
  contactPhone: "Telefonul",
  email: "E-mailul",
  billingAddress: "Adresa",
};

export function mesajZod(err: ZodError, valori?: unknown): string {
  const e = err.errors[0];
  if (!e) return "Date invalide.";
  const cheie = String(e.path[0] ?? "");
  const nume = NUME[cheie] || "Un câmp";
  const v = valori && typeof valori === "object" ? (valori as Record<string, unknown>)[cheie] : undefined;
  if (e.code === "too_big") {
    const max = Number(e.maximum);
    if (e.type === "array") {
      const n = Array.isArray(v) ? v.length : undefined;
      return cheie === "images"
        ? `Ai pus ${n ?? "prea multe"} poze; se pot trimite cel mult ${max}. Scoate ${n ? n - max : "câteva"} sau trimite-ni-le pe WhatsApp.`
        : `${nume}: ai pus ${n ?? "prea multe"}; maximum ${max}.`;
    }
    if (e.type === "string") {
      const n = typeof v === "string" ? v.length : undefined;
      return `${nume} are ${n ? n.toLocaleString("ro") + " de caractere" : "prea multe caractere"}; maximum ${max.toLocaleString("ro")}. Scurtează-l sau trimite-ni-l pe WhatsApp.`;
    }
  }
  if (e.code === "too_small" && e.type === "string") {
    return `${nume} e prea scurt (minimum ${Number(e.minimum)} caractere).`;
  }
  // Mesajele scrise de noi (ex. declaratia de continut) raman cum sunt.
  if (e.code === "custom" || !/[a-z]{3,} (must|should|expected|required|invalid)/i.test(e.message)) return e.message;
  return `${nume}: valoare invalidă.`;
}
