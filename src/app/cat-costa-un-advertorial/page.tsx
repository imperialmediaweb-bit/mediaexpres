import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/data/site";

/**
 * 03.12.2026 (owner: „optimizează pe ce caută oamenii", Google + AI):
 * Google Suggest: „preț advertoriale", „advertoriale ieftine", „advertoriale
 * SEO ieftine". Răspuns direct, cu prețurile NOASTRE reale (packages.ts).
 * Fără prețuri inventate ale altora: doar ce influențează prețul.
 */

const TITLE = "Cât costă un advertorial în 2026: prețuri reale";
const DESCRIPTION =
  "Cât costă un advertorial: 150 lei într-un ziar local, 500 lei în 50 de ziare online (10 lei pe ziar), 400 lei/lună cu abonament. Ce include prețul și ce îl face să crească.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/cat-costa-un-advertorial" },
};

const PRETURI = [
  { t: "Un ziar local", p: "150 lei", d: "Articolul publicat în ziarul online al județului ales, distribuit pe pagina lui de Facebook.", href: "/comanda/noua?pachet=local" },
  { t: "50 de ziare online", p: "500 lei", d: "41 de ziare locale, câte unul pe județ, și 9 naționale. Text rescris diferit pe fiecare, raport cu toate linkurile. Adică 10 lei pe ziar.", href: "/oferta-500" },
  { t: "Abonament lunar", p: "400 lei / lună", d: "Un articol nou în fiecare lună, pe toate cele 50 de ziare, plus bannerul tău 7 zile pe toate ziarele, în fiecare lună. Se anulează oricând.", href: "/oferta-500" },
];

const FAQ = [
  { q: "Cât costă un advertorial?", a: "La MediaExpres: 150 lei pentru un ziar local, 500 lei pentru publicarea în 50 de ziare online (10 lei pe ziar) și 400 lei pe lună pentru abonamentul cu un articol lunar pe toate cele 50. La pachetul de 50 de ziare și la abonament, clientul primește și un banner afișat 7 zile pe toate ziarele. Prețurile sunt finale, cu factură, fără TVA (firma nu e plătitoare de TVA)." },
  { q: "De ce diferă atât de mult prețurile la advertoriale?", a: "Prețul depinde de publicație (o publicație națională mare cere de obicei mult mai mult decât un ziar local), de numărul de publicații, de cine scrie textul, de numărul de linkuri și de durata cât rămâne articolul online." },
  { q: "Ce include prețul de 500 lei?", a: "Publicarea pe 50 de ziare online, rescrierea articolului diferit pe fiecare ziar, linkuri permanente către site-ul tău, distribuirea pe paginile de Facebook ale ziarelor, 3 zile de promovare plătită pe Facebook, trimiterea la indexare și raportul cu toate linkurile." },
  { q: "Trebuie să scriu eu articolul?", a: "Nu. Dacă nu ai articolul, îl scriem noi fără cost suplimentar, pe baza site-ului firmei, și îl poți modifica înainte de publicare." },
  { q: "Există advertoriale ieftine care merită?", a: "Ieftin e bine doar dacă publicația e reală: are știri zilnice, cititori și articolele rămân online. Înainte să plătești, deschide publicația și verifică ce a apărut azi pe ea." },
];

const SCHEMA = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Publicare advertoriale",
    description: DESCRIPTION,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
    areaServed: { "@type": "Country", name: "România" },
    offers: [
      { "@type": "Offer", name: "Un ziar local", price: "150", priceCurrency: "RON" },
      { "@type": "Offer", name: "50 de ziare online", price: "500", priceCurrency: "RON" },
      { "@type": "Offer", name: "Abonament lunar, 50 de ziare", price: "400", priceCurrency: "RON" },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

export default function CatCostaAdvertorialPage() {
  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />

      <section className="bg-brand-navy text-white">
        <div className="container py-16 md:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-gold">Prețuri advertoriale</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-bold leading-tight md:text-6xl">Cât costă un advertorial?</h1>
          <p className="mt-6 max-w-2xl text-lg text-white/85">
            Pe scurt: <strong className="text-white">150 lei</strong> într-un ziar local,{" "}
            <strong className="text-white">500 lei</strong> în 50 de ziare online (10 lei pe ziar) sau{" "}
            <strong className="text-white">400 lei pe lună</strong> cu abonament. Prețuri finale, cu factură.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-5xl">
          <h2 className="h2">Prețurile noastre</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PRETURI.map((x) => (
              <Link key={x.t} href={x.href} className="block rounded-xl border border-slate-200 p-6 transition hover:border-brand-red">
                <h3 className="font-serif text-lg font-bold text-brand-navy">{x.t}</h3>
                <p className="mt-2 text-3xl font-bold text-brand-red">{x.p}</p>
                <p className="mt-3 text-sm text-slate-600">{x.d}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-slate-50">
        <div className="container max-w-3xl">
          <h2 className="h2">Întrebări frecvente</h2>
          <div className="mt-6 space-y-4">
            {FAQ.map((f) => (
              <details key={f.q} className="rounded-xl border border-slate-200 bg-white p-5">
                <summary className="cursor-pointer font-semibold text-brand-navy">{f.q}</summary>
                <p className="mt-3 text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
