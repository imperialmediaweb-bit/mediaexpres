import Link from "next/link";
import { pozaCampanie } from "@/lib/poza-campanie";
import { cache } from "react";
import { posturiPublicate } from "@/lib/autoblog";

// O singura citire din baza pe pagina, impartita intre vitrina si „ultima campanie".
const posturi = cache((n: number) => posturiPublicate(n));
import { PozaCampanie } from "@/components/PozaCampanie";

/** „ZETTUM ." / „IGIENA SERV . (IGIENASERV.RO)" → „ZETTUM" / „IGIENA SERV". */
function numeFirma(f: string | null | undefined): string {
  return (f || "").replace(/\s*\([^)]*\)/g, "").replace(/[\s.,·]+$/g, "").replace(/\s+\./g, "").trim();
}

/**
 * 24.11.2026 (owner: „cand intra astia, sa fie articolele acolo"): ultimele
 * campanii ale clientilor (variantele de pe blog, lib/campanii-vitrina.ts),
 * sub dovezi, pe pagina ofertei. Fara campanii publicate, nu apare nimic.
 */
export async function CampaniiRecente() {
  const toate = await posturi(200);
  const toateCampaniile = toate.filter((p) => (p.keyword || "").startsWith("campanie:"));
  // Cate campanii are fiecare firma (owner: „clientul care a comandat 4 sa se vada").
  const peFirma = new Map<string, number>();
  for (const p of toateCampaniile) {
    const f = numeFirma(p.coverCredit).toLowerCase();
    if (f) peFirma.set(f, (peFirma.get(f) || 0) + 1);
  }
  // 26.11.2026 (owner: „la ultima comandă"): o singura carte pe firma, cea mai noua.
  const vazute = new Set<string>();
  const campanii = toateCampaniile
    .filter((p) => {
      const f = numeFirma(p.coverCredit).toLowerCase() || p.id;
      if (vazute.has(f)) return false;
      vazute.add(f);
      return true;
    })
    .slice(0, 6);
  if (!campanii.length) return null;
  return (
    <section className="section">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold md:text-3xl">Campanii recente</h2>
          <p className="mt-2 text-slate-600">Firme care și-au publicat articolul în cele 50 de ziare, prin MediaExpres.</p>
        </div>
        <div className="mx-auto mt-8 grid max-w-5xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {campanii.map((p) => (
            <Link key={p.id} href={`/blog/${p.slug}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
              <PozaCampanie src={pozaCampanie(p.coverUrl)} firma={numeFirma(p.coverCredit)} />
              <div className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#E4002B]">
                  {numeFirma(p.coverCredit) ? `${numeFirma(p.coverCredit)} · ` : ""}
                  {(peFirma.get(numeFirma(p.coverCredit).toLowerCase()) || 0) > 1
                    ? `${peFirma.get(numeFirma(p.coverCredit).toLowerCase())} campanii`
                    : "50 de ziare"}
                </p>
                <h3 className="mt-1 line-clamp-3 font-semibold text-slate-900">{p.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * 01.12.2026 (owner: „zici: ultima campanie a fost..."): un singur rand, sub
 * pretul de pe /oferta-500, cu cea mai noua campanie publicata (cu acordul
 * clientului, ca in vitrina de mai sus).
 */
export async function UltimaCampanie() {
  const toate = await posturi(200).catch(() => []);
  const p = toate.find((x) => (x.keyword || "").startsWith("campanie:"));
  if (!p) return null;
  const firma = numeFirma(p.coverCredit);
  const cand = p.publishedAt
    ? new Date(p.publishedAt).toLocaleDateString("ro-RO", { day: "numeric", month: "long", timeZone: "Europe/Bucharest" })
    : "";
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="container py-3 text-center text-sm text-slate-700">
        <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500 align-middle" />
        <strong>Ultima campanie:</strong> {firma || "un client"}
        {cand ? `, ${cand}` : ""} — 50 de ziare.{" "}
        <Link href={`/blog/${p.slug}`} className="font-semibold text-brand-red underline">
          Vezi campania
        </Link>
      </div>
    </div>
  );
}
