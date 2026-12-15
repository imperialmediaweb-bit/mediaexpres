import { and, asc, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { appSettings, blogKeywords, blogPosts } from "@/db/schema";
import { ensureBlogTables } from "@/lib/ensure-columns";
import { getCloudinaryConfig, signUploadParams } from "@/lib/cloudinary";
import { SITE } from "@/data/site";
import { pingIndexNowUrl } from "@/lib/indexnow";
import { RETEA_URL } from "@/lib/retea";
import { posteazaPePagina } from "@/lib/facebook-pagina";

/**
 * Autoblogul (03.10.2026).
 *
 * Proprietarul: „hai sa facem si un autoblog... sa fie indexate articolele,
 * poze de la Pixabay sau Pexels, distribuim pe Facebook, ritm 1 pe zi, 2,
 * 1 la 2 zile, pe cuvinte cheie, sa crestem". Un client (Cochlear, 1.500 lei)
 * a venit din cautare organica — de aici ideea.
 *
 * Cum merge: adminul pune o lista de cuvinte cheie si un ritm. Cronul
 * (/api/cron/autoblog, la 30 de minute) ia urmatorul cuvant cand i-a venit
 * randul, cere modelului un articol de ghid (nu reclama), ii cauta o poza,
 * il publica pe /blog/[slug] si il posteaza pe pagina de Facebook daca
 * exista token de pagina. Totul se vede si se poate sterge din
 * /admin/autoblog.
 */

export const RITMURI_BLOG = [
  { id: "2pezi", eticheta: "2 pe zi", oreIntre: 12 },
  { id: "1pezi", eticheta: "1 pe zi", oreIntre: 24 },
  { id: "la2zile", eticheta: "1 la 2 zile", oreIntre: 48 },
  { id: "la3zile", eticheta: "1 la 3 zile", oreIntre: 72 },
] as const;
export type RitmBlogId = (typeof RITMURI_BLOG)[number]["id"];

/** Publicam doar ziua, ora Romaniei: un blog care posteaza la 3 noaptea arata a robot. */
export const ORA_START = 8;
export const ORA_STOP = 21;

export interface SetariAutoblog {
  activ: boolean;
  ritm: RitmBlogId;
  facebook: boolean;
}

/**
 * 08.10.2026 — proprietarul: „sa-i dam drumul la blog". Cu AUTOBLOG_PORNIT=1
 * in Railway, autoblogul porneste singur (1 articol pe zi) cat timp nimeni
 * n-a salvat inca setarile din admin; o salvare din admin are prioritate.
 */
const SETARI_IMPLICITE: SetariAutoblog = { activ: process.env.AUTOBLOG_PORNIT === "1", ritm: "la2zile", facebook: true };

/**
 * Cuvintele cu care porneste, din cautarile reale in Romania (Ubersuggest,
 * 08.10.2026). Se pun singure doar daca lista e goala si AUTOBLOG_PORNIT=1.
 */
/**
 * 03.11.2026 — lista se golise pe 29.10 si blogul s-a oprit cinci zile fara
 * sa observe nimeni. Cand nu mai e niciun cuvant in asteptare, se adauga
 * lotul de mai jos (o singura data: adaugaCuvinte sare peste ce exista deja).
 */
export const CUVINTE_LOT_NOIEMBRIE = [
  "cât costă un comunicat de presă",
  "publicare comunicat de presă în ziare online",
  "anunț de mediu în ziar: ce trebuie să conțină",
  "advertorial: ce este și cât costă",
  "cum scrii un comunicat de presă pentru firma ta",
  "promovare firmă în ziare locale",
  "publicitate în presa locală pentru afaceri mici",
  "backlinkuri din site-uri de știri: merită?",
  "articol sponsorizat în ziar online: avantaje",
  "cum anunți lansarea unui produs în presă",
  "comunicat de presă pentru deschiderea unui magazin",
  "publicitate pentru clinici medicale în presa online",
  "cum promovezi un eveniment în ziare locale",
  "comunicat de presă pentru proiecte cu fonduri europene",
  "obligațiile de publicitate ale proiectelor finanțate din fonduri UE",
  "cum apari în Google cu numele firmei",
  "articole în presă pentru încredere și reputație online",
  "promovare imobiliară în ziare online",
  "cât costă publicitatea în ziare din România",
  "diferența dintre advertorial și comunicat de presă",
  "promovare pentru ONG-uri în presa online",
  "cum promovezi un cabinet de avocatură",
  "promovare online pentru restaurante și cafenele",
  "cum îți faci cunoscută afacerea într-un oraș nou",
  "publicitate pentru firme de construcții",
  "promovare pentru saloane de înfrumusețare",
  "cum obții recenzii de la clienți",
  "PR pentru firme mici fără agenție",
  "cum scrii titlul unui comunicat de presă",
  "greșeli frecvente în comunicatele de presă",
  "cum folosești presa locală în campanii de marketing",
  "promovare pentru magazine online noi",
  "articole despre firmă: cum le folosești în vânzări",
  "SEO local pentru firme din România",
  "cum promovezi un produs nou cu buget mic",
  "comunicat de presă pentru angajări",
  "cum anunți un parteneriat în presă",
  "promovare pentru agenții de turism",
  "comunicat de presă pentru aniversarea firmei",
  "cum măsori rezultatele unei campanii de presă",
];

/**
 * 18.11.2026 — cuvintele pe care WhitePress ia trafic in Romania (blogul lor e
 * pe locul 1-6). Trec in fata cozii (pozitii negative), o singura data.
 */
export const CUVINTE_LOT_WHITEPRESS = [
  "ce este SEO și de ce are nevoie firma ta",
  "marketing digital pentru firme mici",
  "content marketing: ghid pentru afaceri din România",
  "Google Business Profile (Compania mea pe Google): cum îl configurezi",
  "optimizare site pentru Google: pașii de bază",
  "link building: cum obții linkuri din presă",
  "copywriting pentru firme: cum scrii texte care vând",
  "Google Discover: cum apare firma ta acolo",
  "motoarele de căutare: cum te găsesc clienții",
  "linkuri interne și externe: ce contează pentru SEO",
  "social media marketing vs articole în presă",
  "agenție de marketing sau publicare directă în presă?",
  "alternativă la platformele de articole sponsorizate",
  "advertoriale: cum alegi site-urile potrivite",
  "KPI în marketing: cum măsori o campanie de presă",
];

export const CUVINTE_DE_START = [
  "ce este un advertorial",
  "model comunicat de presă",
  "cum scrii un comunicat de presă",
  "advertorial exemple",
  "advertorial vs comunicat de presă",
  "link building",
  "ce este un link dofollow",
  "backlink-uri din presă",
  "ce înseamnă Domain Authority",
  "cum apari în presă cu firma ta",
  "comunicat de presă lansare produs model",
  "comunicat de presă eveniment model",
  "promovare firmă",
  "promovare firmă online",
  "advertorial SEO",
  "link building România",
  "promovare firmă de construcții",
  "promovare cabinet stomatologic",
  "promovare restaurant în presa locală",
  "promovare agenție imobiliară",
  "promovare pensiune turistică",
  "promovare magazin online",
  "promovare eveniment local",
  "PR pentru firme mici",
  "reputație online firmă",
  "ziare online din România",
  "cât costă un advertorial",
  "publicare comunicat de presă",
  "SEO local pentru firme mici",
  "articole sponsorizate",
];

/** Paginile interne pe care modelul are voie sa le lege din articol. */
export const PAGINI_INTERNE = [
  { cale: "/oferta-500", ce: "oferta: advertorial publicat in 50 de ziare online din Romania, 500 lei, cu promovare pe Facebook inclusa" },
  { cale: "/reteaua-noastra", ce: "lista celor 50 de ziare din retea, cu scorurile DA/PA" },
  { cale: "/alege-ziarele", ce: "catalogul de publicatii partenere si influenceri, unde clientul alege unde sa publice" },
  { cale: "/generator-comunicat", ce: "generator gratuit de comunicate de presa" },
  { cale: "/pachete", ce: "pachetele si preturile" },
  { cale: "/blog", ce: "blogul MediaExpres, ghiduri despre PR si presa online" },
] as const;

// ───────────────────────── Setari ─────────────────────────

export async function citesteSetariAutoblog(): Promise<SetariAutoblog> {
  await ensureBlogTables();
  const [r] = await db.select().from(appSettings).where(eq(appSettings.key, "autoblog")).limit(1);
  if (!r) return SETARI_IMPLICITE;
  try {
    const j = JSON.parse(r.value) as Partial<SetariAutoblog>;
    return {
      activ: Boolean(j.activ),
      ritm: RITMURI_BLOG.some((x) => x.id === j.ritm) ? (j.ritm as RitmBlogId) : "1pezi",
      facebook: j.facebook !== false,
    };
  } catch {
    return SETARI_IMPLICITE;
  }
}

export async function salveazaSetariAutoblog(s: SetariAutoblog): Promise<void> {
  await ensureBlogTables();
  await db
    .insert(appSettings)
    .values({ key: "autoblog", value: JSON.stringify(s), updatedAt: new Date() })
    .onConflictDoUpdate({ target: appSettings.key, set: { value: JSON.stringify(s), updatedAt: new Date() } });
}

// ───────────────────────── Cuvinte cheie ─────────────────────────

/** O linie sau o virgula = un cuvant cheie. Fara dubluri, fara goale. */
export function parseazaCuvinte(text: string): string[] {
  const vazute = new Set<string>();
  const out: string[] = [];
  for (const bucata of text.split(/[\n,;]+/)) {
    const c = bucata.replace(/\s+/g, " ").trim().replace(/^[-•*\d.)\s]+/, "").trim();
    if (c.length < 3 || c.length > 120) continue;
    const k = c.toLowerCase();
    if (vazute.has(k)) continue;
    vazute.add(k);
    out.push(c);
  }
  return out;
}

export async function adaugaCuvinte(text: string): Promise<number> {
  await ensureBlogTables();
  const noi = parseazaCuvinte(text);
  if (!noi.length) return 0;
  const existente = await db.select({ keyword: blogKeywords.keyword }).from(blogKeywords);
  const deja = new Set(existente.map((x) => x.keyword.toLowerCase()));
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${blogKeywords.position}), 0)::int` }).from(blogKeywords);
  let poz = max;
  const deInserat = noi.filter((c) => !deja.has(c.toLowerCase())).map((keyword) => ({ keyword, position: ++poz }));
  if (deInserat.length) await db.insert(blogKeywords).values(deInserat);
  return deInserat.length;
}

export async function stergeCuvant(id: string): Promise<void> {
  await ensureBlogTables();
  await db.delete(blogKeywords).where(eq(blogKeywords.id, id));
}

export async function listeazaCuvinte() {
  await ensureBlogTables();
  return db.select().from(blogKeywords).orderBy(asc(blogKeywords.position), asc(blogKeywords.createdAt));
}

// ───────────────────────── Text ─────────────────────────

export function slugDin(text: string): string {
  const fara = text
    .toLowerCase()
    .replace(/[ăâ]/g, "a")
    .replace(/[î]/g, "i")
    .replace(/[șş]/g, "s")
    .replace(/[țţ]/g, "t")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  return fara
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const TAGURI_PERMISE = new Set(["p", "h2", "h3", "ul", "ol", "li", "strong", "em", "a", "blockquote", "br", "table", "thead", "tbody", "tr", "th", "td"]);

/**
 * Pastram doar tagurile de text si doar linkuri interne (relative sau catre
 * site-ul nostru). Modelul n-are voie sa puna linkuri externe: un blog care
 * trimite la site-uri straine la intamplare e exact ce nu vrem.
 */
export function curataHtml(html: string): string {
  const site = SITE.url.replace(/\/$/, "");
  return html
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    // Un <h1> in corp ar concura cu titlul paginii: devine <h2>.
    .replace(/<(\/?)h1\b[^>]*>/gi, "<$1h2>")
    // Linkurile, pereche cu pereche: cele externe raman doar text.
    .replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (m, atribute: string, inner: string) => {
      const href = (atribute.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
      const h = href.trim().replace(new RegExp(`^${site.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`), "");
      return /^\/[a-z0-9\-/]*(#[a-z0-9-]*)?$/i.test(h) ? `<a href="${h}">${inner}</a>` : inner;
    })
    .replace(/<\s*(\/?)\s*([a-z0-9]+)([^>]*)>/gi, (m, inchis: string, tag: string, atribute: string) => {
      const t = tag.toLowerCase();
      if (!TAGURI_PERMISE.has(t)) return "";
      if (inchis) return `</${t}>`;
      if (t === "a") {
        const href = (atribute.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
        const h = href.trim().replace(new RegExp(`^${site.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`), "");
        if (!/^\/[a-z0-9\-/]*(#[a-z0-9-]*)?$/i.test(h)) return "";
        return `<a href="${h}">`;
      }
      return `<${t}>`;
    })
    .replace(/<a>([\s\S]*?)<\/a>/gi, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function numarCuvinte(html: string): number {
  const t = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return t ? t.split(" ").length : 0;
}

export interface ArticolGenerat {
  title: string;
  excerpt: string;
  html: string;
  tags: string[];
  imageQuery: string;
  sources?: { title: string; url: string }[];
}

/** Adrese mediaexpress.ro trimise la indexare Google (Rapid Indexer, prin retea). Nu arunca. */
export async function trimiteLaIndexareGoogle(urls: string[]): Promise<boolean> {
  const key = process.env.RETEA_KEY?.trim();
  if (!key || !urls.length) return false;
  try {
    const r = await fetch(`${RETEA_URL}/api/admin/speedy-urls?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ urls, title: "MediaExpres blog" }),
      signal: AbortSignal.timeout(30000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

function escHtml(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Pastreaza doar sursele cu URL https care raspunde (2xx/3xx). Maxim 4. */
export async function surseVerificate(lista: unknown): Promise<{ title: string; url: string }[]> {
  if (!Array.isArray(lista)) return [];
  const candidati = lista
    .map((x) => ({ title: String((x as { title?: unknown })?.title || "").trim(), url: String((x as { url?: unknown })?.url || "").trim() }))
    .filter((x) => x.title && /^https:\/\/[^\s"<>]+$/i.test(x.url) && !x.url.includes("mediaexpress.ro"))
    .slice(0, 6);
  const ok = await Promise.all(
    candidati.map(async (x) => {
      try {
        const r = await fetch(x.url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0 (compatible; MediaExpresBot/1.0)" } });
        return r.status >= 200 && r.status < 400;
      } catch {
        return false;
      }
    }),
  );
  return candidati
    .filter((_, i) => ok[i])
    .slice(0, 4)
    .map((x) => ({ title: escHtml(x.title.slice(0, 140)), url: escHtml(x.url) }));
}

/** Fara diacritice, litere mici, spatii simple — pentru numararea cuvantului cheie. */
function norm(t: string): string {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}
function textDin(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * 15.12.2026 (owner: „nu verific, pune automat tot, numai să fie cu regulile astea") — lista de verificare
 * din docs/reguli-articole-blog.md §7. Partea mecanica (lungime, structura, cuvant cheie, linkuri) + o
 * verificare AI a faptelor (cifre, firme, ani, experienta pretinsa, promisiuni, dubluri). Intoarce problemele.
 */
export async function verificaArticol(a: { keyword: string; title: string; excerpt: string; html: string; titluriExistente: string[]; caiPermise: string[]; key: string }): Promise<string[]> {
  const p: string[] = [];
  const text = textDin(a.html);
  const cuvinte = numarCuvinte(a.html);
  if (cuvinte < 1600) p.push(`are ${cuvinte} de cuvinte; trebuie 1.600-2.200`);
  if (cuvinte > 2400) p.push(`are ${cuvinte} de cuvinte; maximum 2.200`);
  if (a.title.length > 60) p.push(`titlul are ${a.title.length} de caractere; maximum 60`);
  const kw = norm(a.keyword);
  if (!norm(a.title).includes(kw)) p.push("titlul nu contine cuvantul cheie exact");
  if (a.excerpt.length < 130 || a.excerpt.length > 160) p.push(`meta descrierea are ${a.excerpt.length} de caractere; trebuie 140-155`);
  const primulP = (a.html.match(/<p>([\s\S]*?)<\/p>/i) || [])[1] || "";
  if (!norm(textDin(primulP)).includes(kw)) p.push("primul paragraf nu contine cuvantul cheie");
  if (!/pe scurt/i.test(a.html)) p.push("lipseste caseta „Pe scurt”");
  const h2 = (a.html.match(/<h2>([\s\S]*?)<\/h2>/gi) || []).map((x) => textDin(x));
  const sectiuni = h2.filter((x) => !/întrebări frecvente|intrebari frecvente|surse/i.test(x)).length;
  if (sectiuni < 6 || sectiuni > 8) p.push(`are ${sectiuni} sectiuni <h2>; trebuie 6-8`);
  const iFaq = a.html.search(/<h2>[^<]*(întrebări frecvente|intrebari frecvente)/i);
  const faq = iFaq >= 0 ? (a.html.slice(iFaq).match(/<h3>/gi) || []).length : 0;
  if (faq < 5) p.push(`are ${faq} intrebari frecvente; trebuie 5`);
  const aparitii = kw ? norm(text).split(kw).length - 1 : 0;
  if (aparitii < 4 || aparitii > 8) p.push(`cuvantul cheie apare de ${aparitii} ori; trebuie 4-8`);
  const densitate = cuvinte ? (aparitii * kw.split(" ").length) / cuvinte : 0;
  if (densitate >= 0.015) p.push(`densitatea cuvantului cheie e ${(densitate * 100).toFixed(1)}%; sub 1,5%`);
  const h2cuKw = h2.filter((x) => norm(x).includes(kw)).length + (a.html.match(/<h3>([\s\S]*?)<\/h3>/gi) || []).filter((x) => norm(textDin(x)).includes(kw)).length;
  if (h2cuKw > 2) p.push(`cuvantul cheie apare in ${h2cuKw} subtitluri; maximum 2`);
  const linkuri = [...a.html.matchAll(/<a href="([^"]+)"/gi)].map((m) => m[1].split("#")[0]);
  if (linkuri.length < 2 || linkuri.length > 5) p.push(`are ${linkuri.length} linkuri interne; trebuie 2-5`);
  const straine = linkuri.filter((l) => !a.caiPermise.includes(l));
  if (straine.length) p.push(`linkuri spre pagini care nu exista: ${straine.slice(0, 3).join(", ")}`);
  if (/în concluzie|nu ratați|o experiență de neuitat|în era digitală/i.test(text)) p.push("are fraze goale interzise („în concluzie”, „nu ratați”…)");

  // Verificarea faptelor, cu AI (model ieftin): ce e nesigur se scoate la rescriere.
  try {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${a.key}` },
      body: JSON.stringify({
        model: process.env.AUTOBLOG_VERIFICARE_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        temperature: 0,
        max_tokens: 1200,
        messages: [
          { role: "system", content: 'Esti verificator de fapte la un blog. Citesti articolul si intorci STRICT JSON: {"dublura": boolean (acelasi subiect si aceeasi intentie ca unul din titlurile deja publicate), "neverificate": string[] (fraze scurte, citate exact, care contin sume, preturi, procente, statistici, ani, program, telefoane, adrese, nume de firme/banci/produse/branduri sau „cel mai bun/cel mai nou”), "experienta": string[] (fraze in care autorul pretinde experienta proprie), "promisiuni": string[] (promisiuni sau garantii)}. Doar ce exista in text; liste goale daca nu e nimic.' },
          { role: "user", content: `Cuvant cheie: ${a.keyword}\nTitluri deja publicate: ${a.titluriExistente.slice(0, 60).join(" | ") || "—"}\n\nTitlu: ${a.title}\n\n${text.slice(0, 16000)}` },
        ],
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (r.ok) {
      const d = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const v = JSON.parse(d.choices?.[0]?.message?.content || "{}") as { dublura?: boolean; neverificate?: string[]; experienta?: string[]; promisiuni?: string[] };
      if (v.dublura) p.push("e dublura unui articol deja publicat");
      if (v.neverificate?.length) p.push(`cifre/firme/ani neverificate: ${v.neverificate.slice(0, 6).map((x) => `„${x}”`).join("; ")}`);
      if (v.experienta?.length) p.push(`experienta pretinsa: ${v.experienta.slice(0, 3).map((x) => `„${x}”`).join("; ")}`);
      if (v.promisiuni?.length) p.push(`promisiuni: ${v.promisiuni.slice(0, 3).map((x) => `„${x}”`).join("; ")}`);
    } else {
      p.push(`verificarea faptelor n-a raspuns (${r.status})`);
    }
  } catch {
    p.push("verificarea faptelor n-a raspuns");
  }
  return p;
}

export async function genereazaArticolBlog(keyword: string, titluriExistente: string[], articoleBlog: { title: string; slug: string }[] = []): Promise<ArticolGenerat> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY lipseste");

  // 15.12.2026 (owner): regulile permanente din docs/reguli-articole-blog.md.
  const system = `Esti redactorul blogului MediaExpres (${SITE.url}), un serviciu din Romania care publica advertoriale si comunicate de presa in 50 de ziare online locale si nationale. Scrii ghiduri utile pentru antreprenori si firme mici, in romana corecta cu diacritice (ș, ț cu virgula), ton prietenos si direct, la persoana a II-a.

CONTINUT (regulile Google pentru continut util):
- Scrii pentru oameni: raspuns clar si complet la ce cauta omul.
- Fara umplutura, repetitii sau fraze goale („în concluzie", „nu ratați", „o experiență de neuitat", „în era digitală", „descoperă", „este important de menționat", „joacă un rol crucial").
- NU inventa nimic. Doar fapte stabile si verificabile.
- INTERZIS: sume, preturi, tarife, comisioane, procente, statistici, ani, program, telefoane, adrese, nume de firme/banci/produse/branduri, „cel mai nou / cel mai bun". Unde omul are nevoie de cifre, il trimiti la sursa oficiala, fara cifra.
- Fara exemple cu firme sau orase inventate. Fara sfaturi juridice/financiare personalizate si fara promisiuni („garantat", „locul 1 în Google").
- NU pretinzi experienta proprie („am încercat", „am fost", „la noi, clienții…").
- MediaExpres se mentioneaza o singura data, in final, ca optiune, fara superlative si fara cifre.

STRUCTURA:
- Primul paragraf <p> raspunde direct la intrebare si contine cuvantul cheie exact.
- Imediat dupa: <blockquote><p><strong>Pe scurt</strong></p><ul> cu 3-5 idei </ul></blockquote>.
- 6-8 sectiuni <h2> cu subtitluri clare si diferite (unele cu <h3>), liste si un <table> (cu <thead>/<tbody>, fara cifre inventate) daca are sens.
- La final <h2>Întrebări frecvente</h2> cu EXACT 5 intrebari reale ca <h3>, fiecare cu un raspuns de 2-3 propozitii.
- Lungime: 1.700-2.100 de cuvinte utile.

CUVANTUL CHEIE, fara inghesuiala:
- Expresia exacta: in titlu (la inceput), in primul paragraf, in cel mult 2 subtitluri si de 4-8 ori in tot textul. In rest sinonime si formulari naturale, gramaticale.

SEO:
- Titlu de maximum 60 de caractere, cu cuvantul cheie la inceput.
- "excerpt" = meta descriere de 140-155 de caractere care indeamna la clic.
- 2-5 linkuri interne DOAR catre paginile de mai jos (href relativ, exact cum e scris), cu text descriptiv. Niciun link extern in text.
- HTML simplu: doar <p>, <h2>, <h3>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>, <a>, <table>, <thead>, <tbody>, <tr>, <th>, <td>. Fara <h1>, fara imagini, fara stiluri, fara markdown.
- Nu repeta subiectele deja publicate pe blog.

Pagini interne permise (si articolele de blog de mai jos, doar daca sunt despre acelasi subiect):
${PAGINI_INTERNE.map((p) => `- ${p.cale} — ${p.ce}`).join("\n")}
${articoleBlog.slice(0, 40).map((a) => `- /blog/${a.slug} — articol: ${a.title}`).join("\n")}

Raspunzi STRICT cu JSON: {"title": string, "excerpt": string, "html": string, "tags": string[] (2-4 etichete scurte), "imageQuery": string (2-4 cuvinte in engleza pentru poze stock cu subiectul exact, fara nume de firme), "sources": [{"title": string, "url": string}] (2-4 surse REALE, oficiale si stabile — legislatie.just.ro, anaf.ro, ec.europa.eu, developers.google.com, support.google.com, ro.wikipedia.org, ins.ro; doar URL-uri pe care esti sigur ca exista; mai bine mai putine)}.`;

  const user = `Cuvant cheie: ${keyword}
Titluri deja publicate (nu le repeta): ${titluriExistente.slice(0, 40).join(" | ") || "—"}

Scrie articolul.`;

  // 08.10.2026 — primul articol a iesit la ~550 de cuvinte, doua sectiuni:
  // prea subtire pentru Google. Daca iese sub MIN_CUVINTE, o a doua cerere il
  // rescrie complet, mai lung, pe aceleasi reguli.
  const MIN_CUVINTE = 1600;
  const cere = async (mesaje: { role: "system" | "user" | "assistant"; content: string }[]) => {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o",
        messages: mesaje,
        max_tokens: 9000,
        response_format: { type: "json_object" },
        temperature: 0.7,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = data.choices?.[0]?.message?.content || "";
    try {
      return { raw, j: JSON.parse(raw) as Partial<ArticolGenerat> };
    } catch {
      throw new Error("Raspunsul modelului nu e JSON");
    }
  };

  const mesaje: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
  let { raw, j } = await cere(mesaje);
  let html = curataHtml(String(j.html || ""));
  if (numarCuvinte(html) < MIN_CUVINTE) {
    const nr = numarCuvinte(html);
    ({ raw, j } = await cere([
      ...mesaje,
      { role: "assistant", content: raw },
      {
        role: "user",
        content: `Articolul are doar ${nr} de cuvinte. Rescrie-l COMPLET, la 1.700-2.100 de cuvinte: 6-8 sectiuni <h2> cu informatie noua si utila (nu umplutura, nimic inventat), caseta „Pe scurt” si exact 5 intrebari frecvente. Aceleasi reguli si acelasi format JSON.`,
      },
    ]));
    html = curataHtml(String(j.html || ""));
  }
  // 15.12.2026 (owner): verificarea obligatorie din docs/reguli-articole-blog.md §7, automata.
  // O singura rescriere cu problemele gasite; daca tot pica, articolul NU se publica.
  const caiPermise = [...PAGINI_INTERNE.map((p) => p.cale), ...articoleBlog.map((a) => `/blog/${a.slug}`)];
  let probleme = await verificaArticol({ keyword, title: String(j.title || ""), excerpt: String(j.excerpt || ""), html, titluriExistente, caiPermise, key });
  if (probleme.length) {
    ({ raw, j } = await cere([
      ...mesaje,
      { role: "assistant", content: raw },
      { role: "user", content: `Verificarea a gasit probleme:\n- ${probleme.join("\n- ")}\nRescrie articolul COMPLET si corecteaza TOATE problemele: scoate sau reformuleaza ce e nesigur, fara sa inventezi nimic. Aceleasi reguli si acelasi format JSON.` },
    ]));
    html = curataHtml(String(j.html || ""));
    probleme = await verificaArticol({ keyword, title: String(j.title || ""), excerpt: String(j.excerpt || ""), html, titluriExistente, caiPermise, key });
    if (probleme.length) throw new Error(`Verificarea a picat: ${probleme.slice(0, 4).join("; ")}`.slice(0, 290));
  }
  // YMYL: bani, sanatate, juridic — nota obligatorie.
  if (/credit|împrumut|imprumut|bani|bancă|banca|dobând|dobind|impozit|taxă|taxa|anaf|sănăt|sanat|medic|tratament|juridic|lege|contract|avocat|asigur/i.test(`${keyword} ${String(j.title || "")}`)) {
    html += `\n<p><em>Informațiile au caracter general; verifică la instituția oficială.</em></p>`;
  }
  // 18.11.2026 — „Surse" jos in articol: doar linkurile care chiar raspund.
  const surse = await surseVerificate((j as { sources?: unknown }).sources);
  if (surse.length) {
    html += `\n<h2>Surse</h2>\n<ul>${surse
      .map((x) => `<li><a href="${x.url}" target="_blank" rel="nofollow noopener">${x.title}</a></li>`)
      .join("")}</ul>`;
  }
  const luni = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
  const azi = new Date();
  html += `\n<p><em>Articol actualizat în ${luni[azi.getMonth()]} ${azi.getFullYear()}. Informațiile se pot schimba: verifică-le la sursa oficială.</em></p>`;
  const title = String(j.title || "").trim();
  if (!title || numarCuvinte(html) < 400) throw new Error(`Articol prea scurt sau fara titlu (${numarCuvinte(html)} cuvinte)`);
  return {
    title: title.slice(0, 120),
    excerpt: String(j.excerpt || "").trim().slice(0, 200) || title,
    html,
    tags: Array.isArray(j.tags) ? j.tags.map(String).map((t) => t.trim()).filter(Boolean).slice(0, 4) : [],
    imageQuery: String(j.imageQuery || keyword).trim().slice(0, 60),
  };
}

// ───────────────────────── Poze ─────────────────────────

export interface PozaGasita {
  url: string;
  credit: string;
  sursa: "pexels" | "pixabay";
  paginaSursa?: string;
}

/**
 * 15.12.2026 (owner, reguli §6): 3-4 poze reale cu subiectul exact. Pe langa poza principala, pana la
 * 3 poze Pexels in text, cu descrierea (alt) data de Pexels pentru ce se vede, fara numele fotografului.
 */
export async function cautaPozeText(query: string, n: number, exclude: string[] = []): Promise<{ url: string; alt: string }[]> {
  const pexels = process.env.PEXELS_API_KEY?.trim();
  if (!pexels) return [];
  try {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=12&orientation=landscape`, { headers: { Authorization: pexels } });
    if (!r.ok) return [];
    const j = (await r.json()) as { photos?: { src?: { large?: string }; alt?: string }[] };
    return (j.photos || [])
      .filter((x) => x.src?.large && x.alt && x.alt.trim().length > 8 && !exclude.some((e) => e && x.src!.large!.split("?")[0] === e.split("?")[0]))
      .slice(1, 1 + n)
      .map((x) => ({ url: x.src!.large!, alt: x.alt!.trim().slice(0, 140) }));
  } catch {
    return [];
  }
}

/** Pune pozele inainte de sectiunile <h2> 3, 5 si 7 (nu in FAQ/Surse). */
export function punePozeInText(html: string, poze: { url: string; alt: string }[]): string {
  if (!poze.length) return html;
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  let k = 0;
  let nr = 0;
  return html.replace(/<h2>([\s\S]*?)<\/h2>/gi, (m, titlu: string) => {
    nr++;
    if (/întrebări frecvente|intrebari frecvente|surse/i.test(titlu) || k >= poze.length || ![3, 5, 7].includes(nr)) return m;
    const p = poze[k++];
    return `<p><img src="${p.url}" alt="${esc(p.alt)}" loading="lazy" /></p>\n${m}`;
  });
}

export async function cautaPoza(query: string): Promise<PozaGasita | null> {
  const pexels = process.env.PEXELS_API_KEY?.trim();
  if (pexels) {
    try {
      const r = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape&size=large`,
        { headers: { Authorization: pexels } },
      );
      if (r.ok) {
        const j = (await r.json()) as { photos?: { src?: { large2x?: string; large?: string }; photographer?: string; url?: string }[] };
        const p = j.photos?.find((x) => x.src?.large2x || x.src?.large);
        if (p) {
          return {
            url: (p.src?.large2x || p.src?.large) as string,
            credit: `Foto: ${p.photographer || "Pexels"} / Pexels`,
            sursa: "pexels",
            paginaSursa: p.url,
          };
        }
      } else {
        console.warn("[autoblog] pexels", r.status);
      }
    } catch (e) {
      console.warn("[autoblog] pexels", e instanceof Error ? e.message : e);
    }
  }
  const pixabay = process.env.PIXABAY_API_KEY?.trim();
  if (pixabay) {
    try {
      const r = await fetch(
        `https://pixabay.com/api/?key=${encodeURIComponent(pixabay)}&q=${encodeURIComponent(query)}&image_type=photo&orientation=horizontal&per_page=5&safesearch=true`,
      );
      if (r.ok) {
        const j = (await r.json()) as { hits?: { largeImageURL?: string; webformatURL?: string; user?: string; pageURL?: string }[] };
        const h = j.hits?.find((x) => x.largeImageURL || x.webformatURL);
        if (h) {
          return {
            url: (h.largeImageURL || h.webformatURL) as string,
            credit: `Foto: ${h.user || "Pixabay"} / Pixabay`,
            sursa: "pixabay",
            paginaSursa: h.pageURL,
          };
        }
      } else {
        console.warn("[autoblog] pixabay", r.status);
      }
    } catch (e) {
      console.warn("[autoblog] pixabay", e instanceof Error ? e.message : e);
    }
  }
  return null;
}

/**
 * Poza se copiaza la noi (Cloudinary) cand avem cheile: Pixabay nu permite
 * hotlink, iar o poza care dispare de pe Pexels ne lasa articolul fara
 * imagine. Fara Cloudinary, ramane adresa originala (merge doar la Pexels).
 */
export async function urcaInCloudinary(url: string, publicId: string): Promise<string | null> {
  const cfg = getCloudinaryConfig();
  if (!cfg) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `${cfg.uploadFolder}/blog`;
  const semnat = signUploadParams({ folder, public_id: publicId, timestamp });
  if (!semnat) return null;
  const fd = new FormData();
  fd.set("file", url);
  fd.set("folder", folder);
  fd.set("public_id", publicId);
  fd.set("timestamp", String(timestamp));
  fd.set("signature", String(semnat.signature));
  fd.set("api_key", cfg.apiKey);
  try {
    const r = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, { method: "POST", body: fd });
    if (!r.ok) {
      console.warn("[autoblog] cloudinary", r.status, (await r.text()).slice(0, 200));
      return null;
    }
    const j = (await r.json()) as { secure_url?: string };
    return j.secure_url || null;
  } catch (e) {
    console.warn("[autoblog] cloudinary", e instanceof Error ? e.message : e);
    return null;
  }
}

// ───────────────────────── Facebook ─────────────────────────

/** Textul postarii: titlul, rezumatul si linkul. Fara hashtag-uri, fara emoji-uri in exces. */
export function textPostareFacebook(p: { title: string; excerpt: string; slug: string; keyword?: string | null }): string {
  const baza = `${p.title}\n\n${p.excerpt}\n\nCitește articolul: ${SITE.url}/blog/${p.slug}`;
  // 24.11.2026 — campaniile clientilor (lib/campanii-vitrina.ts): si oferta noastra la final.
  return p.keyword?.startsWith("campanie:")
    ? `${baza}\n\nȘi firma ta poate apărea în 50 de ziare, 500 de lei: ${SITE.url}/oferta-500?utm_source=facebook&utm_medium=organic&utm_campaign=campanie_client`
    : baza;
}

export { configFacebookPagina } from "@/lib/facebook-pagina";

export async function posteazaPeFacebook(postId: string): Promise<{ ok: boolean; motiv?: string }> {
  await ensureBlogTables();
  const [p] = await db.select().from(blogPosts).where(eq(blogPosts.id, postId)).limit(1);
  if (!p) return { ok: false, motiv: "Articolul nu exista" };
  if (p.fbPostId) return { ok: true };
  const r = await posteazaPePagina({ mesaj: textPostareFacebook(p), link: `${SITE.url}/blog/${p.slug}`, poza: p.coverUrl });
  if (!r.ok) {
    await db.update(blogPosts).set({ fbError: r.motiv.slice(0, 300) }).where(eq(blogPosts.id, p.id));
    return { ok: false, motiv: r.motiv };
  }
  await db.update(blogPosts).set({ fbPostId: r.id, fbPostedAt: new Date(), fbError: null }).where(eq(blogPosts.id, p.id));
  return { ok: true };
}

// ───────────────────────── Publicare ─────────────────────────

export function oraRomaniei(d = new Date()): number {
  return Number(new Intl.DateTimeFormat("ro-RO", { hour: "numeric", hour12: false, timeZone: "Europe/Bucharest" }).format(d));
}

/** I-a venit randul urmatorului articol? Dupa ritm si doar in orele de zi. */
export function eRandul(d: { ritm: RitmBlogId; ultimaPublicare: Date | null; acum?: Date }): boolean {
  const acum = d.acum || new Date();
  const ora = oraRomaniei(acum);
  if (ora < ORA_START || ora >= ORA_STOP) return false;
  if (!d.ultimaPublicare) return true;
  // 15.12.2026 (owner, docs/reguli-articole-blog.md): maximum 1 articol la 2 zile, oricare ar fi ritmul ales.
  const ore = Math.max(48, RITMURI_BLOG.find((r) => r.id === d.ritm)?.oreIntre ?? 48);
  // Cu 30 de minute toleranta: cronul ruleaza la 30 de minute si „1 pe zi"
  // nu trebuie sa alunece spre seara cu cate o jumatate de ora pe zi.
  return acum.getTime() - d.ultimaPublicare.getTime() >= (ore - 0.5) * 60 * 60 * 1000;
}

export type RezultatPublicare =
  | { facut: false; motiv: string }
  | { facut: true; id: string; slug: string; title: string; facebook: string };

/**
 * Un articol, daca e cazul. Cu `fortat` ignora ritmul si starea „activ" (butonul
 * „Genereaza acum" din admin), dar tot are nevoie de un cuvant in asteptare.
 */
export async function publicaUrmatorul(opt: { fortat?: boolean; keywordId?: string } = {}): Promise<RezultatPublicare> {
  await ensureBlogTables();
  const setari = await citesteSetariAutoblog();
  if (!opt.fortat) {
    if (!setari.activ) return { facut: false, motiv: "autoblog oprit" };
    const [ultim] = await db
      .select({ publishedAt: blogPosts.publishedAt })
      .from(blogPosts)
      .where(eq(blogPosts.status, "published"))
      .orderBy(desc(blogPosts.publishedAt))
      .limit(1);
    if (!eRandul({ ritm: setari.ritm, ultimaPublicare: ultim?.publishedAt ?? null })) {
      return { facut: false, motiv: "nu e inca randul (ritm sau ora)" };
    }
  }

  if (process.env.AUTOBLOG_PORNIT === "1" && !opt.keywordId) {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(blogKeywords);
    if (n === 0) await adaugaCuvinte(CUVINTE_DE_START.join("\n"));
  }

  if (!opt.keywordId) {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(blogKeywords)
      .where(eq(blogKeywords.status, "pending"));
    if (n === 0) await adaugaCuvinte(CUVINTE_LOT_NOIEMBRIE.join("\n"));
  }

  // Lotul WhitePress: o singura data, in fata cozii.
  if (!opt.keywordId) {
    const existente = await db.select({ keyword: blogKeywords.keyword }).from(blogKeywords);
    const deja = new Set(existente.map((x) => x.keyword.toLowerCase()));
    const noi = CUVINTE_LOT_WHITEPRESS.filter((c) => !deja.has(c.toLowerCase()));
    if (noi.length) {
      await db.insert(blogKeywords).values(noi.map((keyword, i) => ({ keyword, position: -1000 + i })));
    }
  }

  const [cuvant] = opt.keywordId
    ? await db.select().from(blogKeywords).where(eq(blogKeywords.id, opt.keywordId)).limit(1)
    : await db
        .select()
        .from(blogKeywords)
        .where(eq(blogKeywords.status, "pending"))
        .orderBy(asc(blogKeywords.position), asc(blogKeywords.createdAt))
        .limit(1);
  if (!cuvant) return { facut: false, motiv: "niciun cuvant cheie in asteptare" };

  const existente = await db.select({ title: blogPosts.title, slug: blogPosts.slug }).from(blogPosts).orderBy(desc(blogPosts.publishedAt)).limit(60);

  try {
    const art = await genereazaArticolBlog(cuvant.keyword, existente.map((x) => x.title), existente);
    let slug = slugDin(art.title) || slugDin(cuvant.keyword) || `articol-${Date.now()}`;
    const sluguri = new Set(existente.map((x) => x.slug));
    for (let i = 2; sluguri.has(slug); i++) slug = `${slugDin(art.title)}-${i}`;

    let coverUrl: string | null = null;
    let coverCredit: string | null = null;
    let coverSource: string | null = null;
    const poza = await cautaPoza(art.imageQuery || cuvant.keyword);
    if (poza) {
      const copiata = await urcaInCloudinary(poza.url, slug);
      // Pixabay nu permite hotlink: fara copie la noi, articolul ramane fara poza.
      coverUrl = copiata || (poza.sursa === "pexels" ? poza.url : null);
      if (coverUrl) {
        coverCredit = poza.credit;
        coverSource = poza.paginaSursa || poza.sursa;
      }
    }

    // 15.12.2026: pana la 3 poze in text (Pexels, copiate la noi daca se poate).
    try {
      const pozeText = await cautaPozeText(art.imageQuery || cuvant.keyword, 3, coverUrl ? [poza?.url || "", coverUrl] : []);
      const copiate: { url: string; alt: string }[] = [];
      for (let k = 0; k < pozeText.length; k++) {
        const c = await urcaInCloudinary(pozeText[k].url, `${slug}-${k + 2}`).catch(() => null);
        copiate.push({ url: c || pozeText[k].url, alt: pozeText[k].alt });
      }
      art.html = punePozeInText(art.html, copiate);
    } catch {
      /* fara poze in text, articolul ramane cu poza principala */
    }

    const [inserat] = await db
      .insert(blogPosts)
      .values({
        slug,
        keyword: cuvant.keyword,
        title: art.title,
        excerpt: art.excerpt,
        bodyHtml: art.html,
        tags: JSON.stringify(art.tags),
        coverUrl,
        coverCredit,
        coverSource,
        status: "published",
        publishedAt: new Date(),
      })
      .returning({ id: blogPosts.id });
    await db
      .update(blogKeywords)
      .set({ status: "done", postId: inserat.id, usedAt: new Date(), error: null })
      .where(eq(blogKeywords.id, cuvant.id));

    let facebook = "nepostat";
    if (setari.facebook) {
      const fb = await posteazaPeFacebook(inserat.id);
      facebook = fb.ok ? "postat" : `nepostat: ${fb.motiv}`;
    }
    // 08.10.2026 — „sa fim repede gasiti din Google": articolul nou e anuntat
    // imediat motoarelor (IndexNow: Bing, Yandex, Seznam; Google il ia din
    // sitemap-ul dinamic). Nu blocheaza publicarea daca pica.
    await pingIndexNowUrl(`${SITE.url}/blog/${slug}`).catch(() => undefined);
    // 18.11.2026 — Rapid Indexer NU: creditele lui sunt pentru comenzi (user). Doar IndexNow + sitemap.
    console.log(`[autoblog] publicat „${art.title}" (${slug}); facebook: ${facebook}`);
    return { facut: true, id: inserat.id, slug, title: art.title, facebook };
  } catch (e) {
    const motiv = e instanceof Error ? e.message : String(e);
    console.error("[autoblog]", cuvant.keyword, motiv);
    await db.update(blogKeywords).set({ status: "failed", error: motiv.slice(0, 300), usedAt: new Date() }).where(eq(blogKeywords.id, cuvant.id));
    return { facut: false, motiv: `eroare la „${cuvant.keyword}": ${motiv}` };
  }
}

// ───────────────────────── Citire ─────────────────────────

export interface PostBlogDb {
  id: string;
  slug: string;
  keyword: string;
  title: string;
  excerpt: string;
  bodyHtml: string;
  tags: string[];
  coverUrl: string | null;
  coverCredit: string | null;
  coverSource: string | null;
  publishedAt: Date;
  fbPostId: string | null;
  fbPostedAt: Date | null;
  fbError: string | null;
}

function dinRand(r: typeof blogPosts.$inferSelect): PostBlogDb {
  let tags: string[] = [];
  try {
    tags = JSON.parse(r.tags || "[]");
  } catch {
    tags = [];
  }
  return { ...r, tags };
}

/** Articolele publicate, cele mai noi primele. Gol daca baza nu raspunde. */
export async function posturiPublicate(limita = 500): Promise<PostBlogDb[]> {
  try {
    await ensureBlogTables();
    const rows = await db
      .select()
      .from(blogPosts)
      .where(and(eq(blogPosts.status, "published"), lte(blogPosts.publishedAt, new Date())))
      .orderBy(desc(blogPosts.publishedAt))
      .limit(limita);
    return rows.map(dinRand);
  } catch (e) {
    console.error("[autoblog] citire:", e instanceof Error ? e.message : e);
    return [];
  }
}

export async function postDupaSlug(slug: string): Promise<PostBlogDb | null> {
  try {
    await ensureBlogTables();
    const [r] = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1);
    return r && r.status === "published" ? dinRand(r) : null;
  } catch (e) {
    console.error("[autoblog] citire:", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function toatePosturileAdmin(): Promise<PostBlogDb[]> {
  await ensureBlogTables();
  const rows = await db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt)).limit(500);
  return rows.map(dinRand);
}

export async function stergePost(id: string): Promise<void> {
  await ensureBlogTables();
  await db.delete(blogPosts).where(eq(blogPosts.id, id));
  await db.update(blogKeywords).set({ status: "pending", postId: null, usedAt: null }).where(eq(blogKeywords.postId, id));
}

/** Timpul de citire, ca la articolele MDX (200 de cuvinte pe minut). */
export function minuteCitire(html: string): number {
  return Math.max(1, Math.round(numarCuvinte(html) / 200));
}
