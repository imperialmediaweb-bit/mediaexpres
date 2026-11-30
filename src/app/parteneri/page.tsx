import type { Metadata } from "next";
import { Handshake, FileText, Zap, CheckCircle2, Globe, Megaphone, Users, Sparkles, UserRound, Briefcase } from "lucide-react";
import { ApplicationForm } from "./ApplicationForm";
import { Calculator } from "./Calculator";
import { SITE } from "@/data/site";

// 30.11.2026 (owner) — programul de reseller, rescris DOAR cu ce oferim de fapt:
// partenerul plateste pretul obisnuit (500 lei / 50 de ziare), isi stabileste
// singur pretul catre client si primeste raportul fara numele MediaExpres
// (bifa „Comand pentru un client al meu" din formular). Fara discounturi, cont
// separat sau factura lunara — promisiunile vechi nu existau in sistem.
export const metadata: Metadata = {
  title: "Program de parteneri reseller — revinde publicarea în 50 de ziare",
  description:
    "Agenții web, de PR și de marketing, freelanceri, influenceri sau oricine are clienți: revindeți publicarea în 50 de ziare online la prețul vostru. Noi facturăm 500 de lei pe comandă, raportul pentru client vine fără numele MediaExpres.",
  alternates: { canonical: "/parteneri" },
};

const FAQ = [
  { q: "Cât plătesc ca partener?", a: "500 de lei pe comandă pentru publicarea în toate cele 50 de ziare online, cu factură pe firma voastră. Prețul către clientul vostru îl stabiliți voi." },
  { q: "Clientul meu vede numele MediaExpres?", a: "Nu. La fiecare comandă primiți un link de raport în timp real pe adresa unui ziar al rețelei, fără nicio mențiune MediaExpres, cu fiecare ziar, data, ora și linkul articolului, plus descărcare PDF și Excel." },
  { q: "Cum comand pentru un client?", a: "Ca orice comandă: pe site, în chat sau pe WhatsApp. În formular bifați „Comand pentru un client al meu”, iar raportul fără marcă vă vine pe email când pornește publicarea." },
  { q: "Cine scrie articolul?", a: "Ni-l trimiteți voi (text sau Word), sau îl scriem noi fără cost, pe baza site-ului clientului. Puteți alege advertorial, comunicat de presă sau articol SEO." },
];

export default function PartneriPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-navy via-[#141b2d] to-[#3a0d16] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-red/30 blur-3xl" />
        <div className="container relative grid gap-10 py-16 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
          <p className="eyebrow text-brand-gold">Program de parteneri</p>
          <h1 className="h1 mt-3 max-w-3xl text-white">Revinde publicarea în 50 de ziare online, la prețul tău</h1>
          <p className="lead mt-5 max-w-2xl text-white/85">
            Pentru agenții web, de PR și de marketing, freelanceri, influenceri sau oricine are clienți: noi facturăm 500 de lei pe comandă (articol în
            50 de ziare online, distribuit pe 46 de pagini de Facebook, publicat în maximum 12 ore lucrătoare), voi
            stabiliți prețul pentru clientul vostru, iar raportul pentru el vine fără numele MediaExpres.
          </p>
          <a href="#aplica" className="mt-8 inline-block rounded-lg bg-brand-red px-6 py-3 font-bold text-white hover:bg-brand-red/90">
            Aplică pentru parteneriat →
          </a>
          <a href="/cont/login?next=/cont/reseller" className="ml-3 mt-8 inline-block rounded-lg border border-white/40 px-6 py-3 font-bold text-white hover:bg-white/10">
            Intră în panoul de reseller
          </a>
          </div>
          <Calculator />
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="container grid grid-cols-2 gap-4 py-6 text-center md:grid-cols-4">
          {[
            ["50", "ziare online, 41 județene și 9 naționale"],
            ["46", "pagini de Facebook pe care se distribuie"],
            ["12 ore", "publicare, în zilele lucrătoare"],
            ["Live", "raport cu fiecare link, fără numele nostru"],
          ].map(([n, t]) => (
            <div key={n}>
              <p className="font-serif text-3xl font-bold text-brand-red">{n}</p>
              <p className="mt-1 text-xs text-slate-600">{t}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section bg-white">
        <div className="container grid gap-6 md:grid-cols-3">
          <Card icon={<Handshake className="h-6 w-6 text-brand-red" />} title="500 de lei pe comandă, prețul tău la client" desc="Plătiți prețul obișnuit al ofertei, cu cardul sau prin OP, cu factură pe firma voastră. Diferența până la prețul vostru e câștigul vostru." />
          <Card icon={<FileText className="h-6 w-6 text-brand-red" />} title="Raport fără numele nostru" desc="Linkul de raport în timp real e pe adresa unui ziar al rețelei, fără mențiunea MediaExpres: ziarele, data, ora, linkurile și descărcare PDF / Excel." />
          <Card icon={<Zap className="h-6 w-6 text-brand-red" />} title="Comandă ca de obicei" desc="Pe site, în chat sau pe WhatsApp. Bifați „Comand pentru un client al meu” și restul merge automat." />
        </div>
      </section>

      <section className="section bg-slate-50">
        <div className="container">
          <h2 className="h2 text-center">Pentru cine e programul</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
            Pentru oricine are o firmă sau un PFA și clienți care vor să apară în presă. Nu trebuie să fiți agenție de PR: comandați la 500 de lei și vindeți la prețul vostru.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Public icon={<Globe className="h-6 w-6" />} titlu="Agenții web și de SEO" text="Le faceți clientului site-ul sau SEO-ul? Adăugați „articol în 50 de ziare” la pachet, cu linkuri spre site-ul lui." />
            <Public icon={<Megaphone className="h-6 w-6" />} titlu="Agenții de PR și comunicare" text="Distribuiți comunicatele clienților în presa locală și națională dintr-o singură comandă, cu raport de prezentat." />
            <Public icon={<Briefcase className="h-6 w-6" />} titlu="Agenții de marketing" text="Un serviciu în plus pentru clienții de social media și reclame: apariții în presă, permanente, cu raport." />
            <Public icon={<Sparkles className="h-6 w-6" />} titlu="Influenceri și creatori" text="Branduri cu care lucrați vor și presă? Le vindeți articolul în 50 de ziare, la prețul vostru." />
            <Public icon={<Users className="h-6 w-6" />} titlu="Freelanceri și consultanți" text="Copywriteri, contabili, consultanți de fonduri europene: clienții voștri au nevoie de vizibilitate și de dovezi în presă." />
            <Public icon={<UserRound className="h-6 w-6" />} titlu="Orice PFA sau firmă cu clienți" text="Cunoașteți firme care vor să apară în ziare? Comandați pentru ele pe PFA-ul sau firma voastră și păstrați diferența de preț." />
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Ce vede clientul tău</p>
            <h2 className="h2 mt-2">Un raport curat, fără numele nostru</h2>
            <p className="mt-4 text-slate-600">
              Clientul primește de la tine un link pe adresa unui ziar al rețelei. Vede titlul campaniei lui, fiecare ziar
              în care a apărut articolul, cu data, ora și linkul, și îl poate descărca în PDF sau Excel. Nicăieri nu
              scrie MediaExpres, așa că serviciul rămâne al tău.
            </p>
          </div>
          {/* Macheta raportului (exemplu, nu date reale). */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
            <div className="rounded-xl bg-white p-5 shadow">
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-red">Raport publicare · se actualizează singur</p>
              <p className="mt-2 font-serif text-lg font-bold text-brand-navy">Raport publicare — Firma clientului tău</p>
              <div className="mt-4 divide-y divide-slate-100 text-sm">
                {[
                  ["Iași Expres", "09:12"],
                  ["Cluj Expres", "09:40"],
                  ["Timiș Expres", "10:05"],
                  ["România Expres", "10:31"],
                ].map(([z, o]) => (
                  <div key={z} className="flex items-center justify-between py-2">
                    <span className="font-medium text-slate-800">✓ {z}</span>
                    <span className="text-xs text-slate-500">azi, {o} · <span className="text-brand-navy underline">vezi articolul</span></span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex gap-2 text-xs">
                <span className="rounded bg-slate-100 px-2 py-1">Descarcă PDF</span>
                <span className="rounded bg-slate-100 px-2 py-1">Descarcă Excel</span>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-slate-500">Machetă. Raportul real are toate cele 50 de ziare.</p>
          </div>
        </div>
      </section>

      <section className="section bg-slate-50">
        <div className="container max-w-3xl">
          <h2 className="h2">Cum funcționează</h2>
          <ol className="mt-6 space-y-4">
            {[
              "Intrați în panoul de reseller (cont fără parolă, cu link pe email) și apăsați „Comandă nouă pentru un client”. Sau comandați pe site, în chat ori pe WhatsApp, bifând „Comand pentru un client al meu”.",
              "Plătiți 500 de lei (card sau OP). Factura vine pe firma voastră.",
              "Publicăm în maximum 12 ore lucrătoare, sau eșalonat pe 3 zile / 2 săptămâni, cum alegeți.",
              "În panou, la fiecare comandă, copiați linkul de raport fără marcă și îl dați clientului (vine și pe email).",
            ].map((t, i) => (
              <li key={t} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <span><strong>{i + 1}.</strong> {t}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-slate-600">
            Întrebări? WhatsApp {SITE.phone} sau {SITE.email}.
          </p>
        </div>
      </section>

      <section className="section bg-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            }),
          }}
        />
        <div className="container max-w-3xl">
          <h2 className="h2">Întrebări despre parteneriat</h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200">
            {FAQ.map((f) => (
              <details key={f.q} className="p-5">
                <summary className="cursor-pointer font-semibold text-brand-navy">{f.q}</summary>
                <p className="mt-3 text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="aplica" className="section bg-white">
        <div className="container max-w-3xl">
          <h2 className="h2">Aplică pentru parteneriat</h2>
          <p className="lead mt-3 text-slate-600">
            Spuneți-ne cine sunteți și cam câte comenzi estimați. Vă răspundem în maximum 12 ore lucrătoare. Puteți
            comanda și imediat, fără să așteptați răspunsul.
          </p>
          <div className="mt-8">
            <ApplicationForm />
          </div>
        </div>
      </section>
    </>
  );
}

function Card({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-6">
      {icon}
      <h3 className="mt-3 font-serif text-lg font-bold text-brand-navy">{title}</h3>
      <p className="mt-2 text-sm text-slate-600">{desc}</p>
    </div>
  );
}

function Public({ icon, titlu, text }: { icon: React.ReactNode; titlu: string; text: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="inline-flex rounded-xl bg-red-50 p-3 text-brand-red">{icon}</div>
      <h3 className="mt-4 font-serif text-lg font-bold text-brand-navy">{titlu}</h3>
      <p className="mt-2 text-sm text-slate-600">{text}</p>
    </div>
  );
}
