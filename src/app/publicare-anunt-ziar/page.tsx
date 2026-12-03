import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { waLink } from "@/lib/whatsapp";

/**
 * 03.12.2026 (owner: „optimizează pe ce caută oamenii și ce avem noi", pentru
 * Google și pentru motoarele AI). Google Suggest: „anunț ziar autorizație de
 * construire / mediu / începere lucrări / pierdere acte", „publicare anunț ziar
 * local / național / online". Serviciul = anunțurile oficiale din rețea
 * (110 lei, pachet mediu 2 etape 199 lei), comandate aici prin WhatsApp/email.
 * Regula paginilor indexate: fără linkuri spre ziarele rețelei.
 */

const TITLE = "Publicare anunț în ziar local: mediu, urbanism, pierdere acte";
const DESCRIPTION =
  "Publicăm anunțul obligatoriu în ziarul online al județului tău: autorizație de mediu (etapa 1 și 2), PUZ/PUD, începere lucrări, pierdere acte. 110 lei, cu dovadă și factură.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/publicare-anunt-ziar" },
};

const TIPURI = [
  { t: "Autorizație / acord de mediu — etapa 1", d: "Anunțul despre depunerea solicitării la Agenția pentru Protecția Mediului.", p: "110 lei" },
  { t: "Autorizație / acord de mediu — etapa 2", d: "Anunțul despre decizia de încadrare sau emiterea actului.", p: "110 lei" },
  { t: "Mediu — ambele etape (pachet)", d: "Etapa 1 și etapa 2, în același ziar, cu o singură comandă.", p: "199 lei" },
  { t: "Urbanism — PUZ / PUD / PUG", d: "Anunțul de consultare a publicului pentru planurile urbanistice.", p: "110 lei" },
  { t: "Începere lucrări / autorizație de construire", d: "Anunțul public despre lucrările autorizate.", p: "110 lei" },
  { t: "Pierdere acte", d: "Certificat de înregistrare, ștampilă, legitimație, alte documente declarate pierdute.", p: "110 lei" },
];

const FAQ = [
  { q: "Cât costă publicarea unui anunț în ziar?", a: "110 lei pentru un anunț (mediu, urbanism, începere lucrări, pierdere acte). Pentru autorizația de mediu, ambele etape costă 199 lei împreună. Prețul include factura și pagina de dovadă." },
  { q: "În ce ziar apare anunțul?", a: "În ziarul online al județului în care e proiectul sau în care locuiți: avem câte un ziar local de știri în fiecare dintre cele 41 de județe și în București." },
  { q: "Se modifică textul anunțului?", a: "Nu. Anunțul se publică exact cum ni-l trimiteți, cuvânt cu cuvânt, fără rescriere." },
  { q: "Primesc dovada publicării?", a: "Da. Anunțul are o pagină proprie, cu data și ora publicării, pe care o puteți salva ca PDF și depune la dosar. Primiți linkul pe e-mail." },
  { q: "Cum plătesc?", a: "Cu cardul, cu factură emisă automat, sau prin ordin de plată pe factură. La plata cu cardul anunțul apare imediat; la OP, după confirmarea plății." },
  { q: "Autoritatea acceptă anunțul publicat online?", a: "Cerințele diferă de la o autoritate la alta (APM, primărie). Vă recomandăm să verificați înainte ce formă de publicare cere autoritatea la care depuneți dosarul." },
];

const SCHEMA = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    name: TITLE,
    serviceType: "Publicare anunțuri oficiale în presa locală",
    description: DESCRIPTION,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
    areaServed: { "@type": "Country", name: "România" },
    offers: [
      { "@type": "Offer", name: "Anunț (mediu, urbanism, începere lucrări, pierdere acte)", price: "110", priceCurrency: "RON" },
      { "@type": "Offer", name: "Anunț de mediu — ambele etape", price: "199", priceCurrency: "RON" },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

const BTN =
  "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-red px-8 py-4 text-lg font-bold text-white shadow-xl shadow-brand-red/20 transition hover:bg-brand-red/90 sm:w-auto";

export default function PublicareAnuntZiarPage() {
  const wa =
    waLink(SITE.phone, "Bună ziua! Vreau să public un anunț în ziar (tip: …, județul: …). Vă trimit textul.") || `mailto:${SITE.email}`;
  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />

      <section className="bg-brand-navy text-white">
        <div className="container py-16 md:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-gold">Anunțuri în ziar</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-bold leading-tight md:text-6xl">
            Publicare anunț în ziarul local al județului tău
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/85">
            Autorizație de mediu, PUZ/PUD, începere lucrări sau pierdere acte: publicăm anunțul exact cum îl trimiți,
            în ziarul online al județului, cu pagină de dovadă și factură.
          </p>
          <div className="mt-8 flex flex-wrap items-end gap-6">
            <div>
              <p className="text-5xl font-bold">110 lei</p>
              <p className="text-sm text-white/70">un anunț · mediu, ambele etape: 199 lei</p>
            </div>
            <a href={wa} className={BTN}>Trimite anunțul pe WhatsApp</a>
          </div>
          <p className="mt-4 text-sm text-white/70">
            Sau pe e-mail: {SITE.email} · Telefon: {SITE.phone}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-5xl">
          <h2 className="h2">Ce anunțuri publicăm</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {TIPURI.map((x) => (
              <div key={x.t} className="rounded-xl border border-slate-200 p-6">
                <h3 className="font-serif text-lg font-bold text-brand-navy">{x.t}</h3>
                <p className="mt-2 text-sm text-slate-600">{x.d}</p>
                <p className="mt-3 font-bold text-brand-red">{x.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-slate-50">
        <div className="container max-w-3xl">
          <h2 className="h2">Cum se publică</h2>
          <ol className="mt-6 space-y-4 text-slate-700">
            <li><strong>1. Ne trimiți textul</strong> anunțului și județul (WhatsApp sau e-mail).</li>
            <li><strong>2. Plătești</strong> cu cardul sau prin ordin de plată, cu factură.</li>
            <li><strong>3. Publicăm anunțul</strong> exact cum l-ai scris, în ziarul județului.</li>
            <li><strong>4. Primești linkul</strong> paginii de dovadă, cu data și ora, de salvat ca PDF.</li>
          </ol>
          <div className="mt-8"><a href={wa} className={BTN}>Trimite anunțul pe WhatsApp</a></div>
        </div>
      </section>

      <section className="section">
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
