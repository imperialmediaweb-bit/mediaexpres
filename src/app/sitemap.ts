import type { MetadataRoute } from "next";
import { SITE } from "@/data/site";
import { getAllSlugs } from "@/lib/mdx";
import { posturiPublicate } from "@/lib/autoblog";
import { COUNTIES } from "@/data/counties";
import { TEMPLATES } from "@/data/templates";
import { INDUSTRIES } from "@/data/industries";

// Articolele autoblogului vin din baza: harta se face la fiecare cerere, ca Google
// sa vada articolul nou imediat, nu peste o ora.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url;
  // 13.12.2026 — date reale de modificare (Bing: lastmod onest; „azi" pe toate paginile scade încrederea).
  // Paginile fixe: ultima rescriere de conținut. Ghidurile noi au data lor.
  const now = new Date("2026-12-01T00:00:00Z");
  const ghiduri = new Date("2026-12-13T00:00:00Z");

  const staticPages = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly" as const, priority: 1 },
    { url: `${base}/pachete`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.9 },
    // Landingul din campania Facebook — pagina cu cel mai mult trafic platit.
    { url: `${base}/advertoriale-seo`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: `${base}/en`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.9 },
    // 03.12.2026 — paginile pe căutările reale (Google Suggest) și pentru motoarele AI.
    { url: `${base}/advertoriale-ieftine`, lastModified: ghiduri, changeFrequency: "monthly" as const, priority: 0.9 },
    { url: `${base}/pachete-advertoriale`, lastModified: ghiduri, changeFrequency: "monthly" as const, priority: 0.9 },
    { url: `${base}/advertoriale`, lastModified: ghiduri, changeFrequency: "monthly" as const, priority: 0.95 },
    { url: `${base}/ce-este-un-advertorial`, lastModified: ghiduri, changeFrequency: "monthly" as const, priority: 0.9 },
    { url: `${base}/publicare-comunicat-de-presa`, lastModified: ghiduri, changeFrequency: "monthly" as const, priority: 0.95 },
    { url: `${base}/cat-costa-un-advertorial`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.9 },
    { url: `${base}/publicare-anunt-ziar`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.85 },
    { url: `${base}/comunicat-presa-finalizare-proiect-pnrr`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.85 },
    // /oferta-500 e noindex intentionat (linkurile spre cele 50 de ziare), deci nu sta in sitemap.
    // Lista celor 50 de publicatii: pagina cu cel mai mult continut unic din site.
    // 15.11.2026 — ghidul de comanda (clip + capturi).
    { url: `${base}/cum-comanzi`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reteaua-noastra`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.85 },
    // Clientul bifeaza singur publicatiile si plateste exact cat a bifat.
    { url: `${base}/alege-ziarele`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.85 },
    { url: `${base}/exemple`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${base}/statistici`, lastModified: now, changeFrequency: "daily" as const, priority: 0.7 },
    { url: `${base}/transparenta`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.75 },
    { url: `${base}/ritm-publicare`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 },
    { url: `${base}/generator-comunicat`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.85 },
    { url: `${base}/audit-mentiuni`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/sabloane`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.75 },
    { url: `${base}/despre`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.6 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${base}/strateg-ai`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${base}/parteneriat`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${base}/parteneri`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${base}/legal/termeni`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${base}/legal/confidentialitate`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${base}/legal/cookies`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${base}/legal/gdpr`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.3 },
  ];

  const blog = getAllSlugs().map((slug) => ({
    url: `${base}/blog/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  // Autoblog (03.10.2026): articolele generate, ca Google sa le gaseasca repede.
  const autoblog = (await posturiPublicate()).map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: p.publishedAt,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const counties = COUNTIES.map((c) => ({
    url: `${base}/publicare-comunicat-${c.slug}`,
    lastModified: now,
    // 18.11.2026: au stirile zilnice din ziarul local.
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  const templates = TEMPLATES.map((t) => ({
    url: `${base}/sabloane/${t.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.65,
  }));

  const industries = INDUSTRIES.map((i) => ({
    url: `${base}/comunicate-presa-${i.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  return [...staticPages, ...blog, ...autoblog, ...counties, ...templates, ...industries];
}
