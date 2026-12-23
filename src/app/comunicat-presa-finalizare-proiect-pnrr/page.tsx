import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/data/site";
import { NEWSPAPERS } from "@/data/newspapers";

/**
 * 03.12.2026 (owner: „optimizează pe ce caută oamenii"): Google Suggest dă
 * „comunicat de presă finalizare proiect PNRR" și „comunicat de presă model".
 * Pagina: model gata de completat + publicarea lui (ziarul județului sau 50 de
 * ziare). Fără afirmații juridice ferme: obligațiile exacte sunt în contractul
 * de finanțare al fiecăruia.
 */

const TITLE = "Comunicat de presă finalizare proiect PNRR: model și publicare";
const DESCRIPTION =
  "Model gratuit de comunicat de presă pentru începerea sau finalizarea unui proiect PNRR ori cu fonduri europene, plus publicarea lui în ziarul local (300 lei) sau în 50 de ziare (500 lei).";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/comunicat-presa-finalizare-proiect-pnrr" },
};

const MODEL = `COMUNICAT DE PRESĂ
[Localitatea], [data]

[Numele firmei], cu sediul în [localitate, județ], anunță finalizarea proiectului „[titlul proiectului]”, cod [cod proiect], finanțat prin Planul Național de Redresare și Reziliență (PNRR), [componenta / investiția], în baza contractului de finanțare nr. [număr] din [data].

Valoarea totală a proiectului este de [valoare] lei, din care finanțarea nerambursabilă este de [valoare] lei.

Obiectivul proiectului a fost [obiectivul general, într-o frază]. Prin proiect s-au realizat: [rezultatul 1], [rezultatul 2], [rezultatul 3].

Perioada de implementare: [data începerii] – [data finalizării].

Date de contact: [nume persoană], [funcție], telefon [număr], e-mail [adresă].

„Conținutul acestui material nu reprezintă în mod obligatoriu poziția oficială a Uniunii Europene sau a Guvernului României.”`;

const FAQ = [
  { q: "Este obligatoriu comunicatul de presă la finalizarea unui proiect PNRR?", a: "Pentru multe proiecte, da: contractele de finanțare din PNRR și din fonduri europene prevăd măsuri de informare și publicitate, de obicei la începutul și la finalizarea proiectului. Ce anume trebuie publicat, unde și când scrie în contractul dumneavoastră și în ghidul de identitate vizuală al programului." },
  { q: "Ce trebuie să conțină comunicatul?", a: "De regulă: numele beneficiarului, titlul și codul proiectului, programul de finanțare, valoarea totală și cea nerambursabilă, obiectivul, rezultatele, perioada de implementare, datele de contact și mențiunea despre conținut cerută de program. Modelul de pe această pagină le are pe toate." },
  { q: "Unde public comunicatul?", a: "În ziarul online al județului în care s-a derulat proiectul (300 lei) sau în 50 de ziare online, câte unul în fiecare județ plus 9 naționale (500 lei). Primiți linkurile și raportul de publicare, pe care îl puteți pune la dosarul proiectului." },
  { q: "Îl puteți scrie voi?", a: "Da. Ne trimiteți datele proiectului, iar comunicatul îl scriem noi, fără cost suplimentar, și vi-l trimitem spre aprobare înainte de publicare." },
  { q: "Se modifică textul?", a: "Dacă cereți, comunicatul se publică exact cum l-ați trimis, fără nicio rescriere, cum se cere de obicei la comunicatele oficiale." },
];

const SCHEMA = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Publicare comunicat de presă pentru proiecte PNRR și fonduri europene",
    description: DESCRIPTION,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
    areaServed: { "@type": "Country", name: "România" },
    offers: [
      { "@type": "Offer", name: "Ziarul local al județului", price: "200", priceCurrency: "RON" },
      { "@type": "Offer", name: "50 de ziare online", price: "500", priceCurrency: "RON" },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

const BTN =
  "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-red px-6 py-4 text-base font-bold text-white transition hover:bg-brand-red/90 sm:w-auto";

export default function ComunicatPnrrPage() {
  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />

      <section className="bg-brand-navy text-white">
        <div className="container py-16 md:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-gold">Proiecte PNRR și fonduri europene</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-bold leading-tight md:text-6xl">
            Comunicat de presă pentru finalizarea unui proiect PNRR
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/85">
            Model gratuit, gata de completat, și publicarea lui în presa online: în ziarul județului tău sau în 50 de
            ziare din toată țara, cu raport de publicare pentru dosarul proiectului.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a href="#ziarul-judetului" className={BTN}>Ziarul județului — 300 lei</a>
            <Link href="/comanda/noua?pachet=promo-50" className={BTN}>50 de ziare — 500 lei</Link>
          </div>
        </div>
      </section>

      <section id="ziarul-judetului" className="section bg-slate-50">
        <div className="container max-w-4xl">
          {/* 23.12.2026 (owner: „pentru astea europene 300, pentru advertoriale 200"): comunicatul de
              proiect european se comandă pe pagina dedicată a ziarului județului, 300 lei, plată pe loc. */}
          <h2 className="h2">Alege ziarul județului — 300 lei</h2>
          <p className="mt-3 text-slate-600">Fiecare ziar are pagina lui pentru comunicatele de proiect european: completezi textul, plătești cu cardul sau prin OP și primești linkul publicării pentru dosar.</p>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {NEWSPAPERS.filter((n) => n.type === "local").map((n) => (
              <a key={n.url} href={`${n.url}/comunicat-proiect-european`} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-brand-red hover:text-brand-red">
                {n.county} <span className="block text-xs font-normal text-slate-500">{n.name}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-3xl">
          <h2 className="h2">Model de comunicat de presă — finalizare proiect</h2>
          <p className="mt-3 text-slate-600">Copiază modelul, completează câmpurile dintre paranteze și verifică în contractul de finanțare mențiunile obligatorii ale programului tău.</p>
          <pre className="mt-6 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm leading-relaxed text-slate-800">{MODEL}</pre>
          <p className="mt-4 text-sm text-slate-600">
            Pentru începerea proiectului, schimbă „anunță finalizarea” cu „anunță începerea implementării” și trece
            rezultatele estimate. Mai multe modele:{" "}
            <Link href="/sabloane" className="font-semibold text-brand-red underline">12 șabloane de comunicat de presă</Link>.
          </p>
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
