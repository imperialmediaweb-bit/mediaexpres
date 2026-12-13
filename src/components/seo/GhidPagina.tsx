import Link from "next/link";
import Image from "next/image";
import { SITE } from "@/data/site";
import { DateReale } from "./DateReale";

/**
 * 13.12.2026 (owner: „să fiu găsit în Google și în motoarele AI"): pagină-răspuns
 * pe o căutare reală (Search Console). Răspuns direct sus (ce citează AI-ul),
 * secțiuni scurte, tabel, întrebări frecvente cu FAQPage + Article în JSON-LD,
 * legături spre paginile înrudite. Doar fapte despre serviciul nostru.
 */
export interface SectiuneGhid {
  h2: string;
  p?: string[];
  lista?: string[];
  tabel?: { cap: string[]; randuri: string[][] };
}

export interface GhidProps {
  url: string;
  eticheta: string;
  h1: string;
  raspuns: string;
  sectiuni: SectiuneGhid[];
  faq: { q: string; a: string }[];
  inrudite: { href: string; t: string }[];
  actualizat: string;
  /** Poză (Pexels, licență liberă) cu text alternativ descriptiv, pentru Google Images. */
  imagine?: { src: string; alt: string; w: number; h: number };
}

export function GhidPagina(g: GhidProps) {
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: g.h1,
      description: g.raspuns,
      dateModified: g.actualizat,
      inLanguage: "ro-RO",
      mainEntityOfPage: `${SITE.url}${g.url}`,
      ...(g.imagine ? { image: `${SITE.url}${g.imagine.src}` } : {}),
      author: { "@type": "Organization", name: SITE.name, url: SITE.url },
      publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: g.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "MediaExpres", item: SITE.url },
        { "@type": "ListItem", position: 2, name: g.h1, item: `${SITE.url}${g.url}` },
      ],
    },
  ];

  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <section className="bg-brand-navy text-white">
        <div className="container py-14 md:py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-gold">{g.eticheta}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-bold leading-tight md:text-5xl">{g.h1}</h1>
          <p className="mt-6 max-w-2xl text-lg text-white/90">{g.raspuns}</p>
          <p className="mt-4 text-xs text-white/60">Actualizat: {new Date(g.actualizat).toLocaleDateString("ro-RO")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/oferta-500" className="rounded-lg bg-brand-red px-5 py-3 font-semibold text-white hover:opacity-90">
              Publică în 50 de ziare, 500 lei
            </Link>
            <Link href="/pachete" className="rounded-lg border border-white/40 px-5 py-3 font-semibold text-white hover:bg-white/10">
              Vezi toate pachetele
            </Link>
          </div>
        </div>
      </section>

      <article className="section">
        <div className="container max-w-3xl space-y-12">
          {g.imagine && (
            <figure>
              <Image
                src={g.imagine.src}
                alt={g.imagine.alt}
                width={g.imagine.w}
                height={g.imagine.h}
                sizes="(max-width: 768px) 100vw, 768px"
                className="w-full rounded-2xl object-cover"
                style={{ maxHeight: 460 }}
                priority
              />
              <figcaption className="mt-2 text-xs text-slate-500">{g.imagine.alt}. Foto: Pexels.</figcaption>
            </figure>
          )}
          <DateReale />
          {g.sectiuni.map((s) => (
            <section key={s.h2}>
              <h2 className="h2">{s.h2}</h2>
              {s.p?.map((t) => (
                <p key={t} className="mt-4 text-slate-700">{t}</p>
              ))}
              {s.lista && (
                <ul className="mt-4 list-disc space-y-2 pl-6 text-slate-700">
                  {s.lista.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
              {s.tabel && (
                <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <tr>{s.tabel.cap.map((c) => <th key={c} className="px-4 py-3">{c}</th>)}</tr>
                    </thead>
                    <tbody>
                      {s.tabel.randuri.map((r) => (
                        <tr key={r.join("|")} className="border-t border-slate-100">
                          {r.map((c, i) => <td key={i} className={`px-4 py-3 ${i === 0 ? "font-semibold text-brand-navy" : "text-slate-700"}`}>{c}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      </article>

      <section className="section bg-slate-50">
        <div className="container max-w-3xl">
          <h2 className="h2">Întrebări frecvente</h2>
          <div className="mt-6 space-y-4">
            {g.faq.map((f) => (
              <details key={f.q} className="rounded-xl border border-slate-200 bg-white p-5">
                <summary className="cursor-pointer font-semibold text-brand-navy">{f.q}</summary>
                <p className="mt-3 text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-3xl">
          <h2 className="h2">Citește și</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {g.inrudite.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block rounded-lg border border-slate-200 p-4 font-medium text-brand-navy hover:border-brand-red">
                  {l.t} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
