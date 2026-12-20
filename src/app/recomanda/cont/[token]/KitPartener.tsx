"use client";

import { useState } from "react";
import { DOMENII, RAPORT_EXEMPLU } from "./materiale";

const BANNERE = [
  { f: "banner-300x250.jpg", w: 300, h: 250, unde: "Lângă articole (300×250)" },
  { f: "banner-728x90.jpg", w: 728, h: 90, unde: "Sus pe pagină (728×90)" },
  { f: "banner-160x600.jpg", w: 160, h: 480, unde: "Pe lateral (160×480)" },
  { f: "banner-320x50.png", w: 320, h: 50, unde: "Pe telefon (320×50)" },
];

/** 20.12.2026 (owner: „videourile noastre… ca reel, ca materiale") — clipurile reclamei noastre, verticale. */
const CLIPURI = [
  { f: "clip-oferta-37s", unde: "Clip de 37 de secunde (Reel, Story, TikTok)" },
  { f: "clip-oferta-53s", unde: "Clip de 53 de secunde (Reel, TikTok, YouTube Shorts)" },
];

/** 20.12.2026 (owner: „bannere pentru asta… advertoriale, comunicat… pentru astea de ales") — pentru linkul cu ziare la alegere. */
const BANNERE_ZIAR = [
  { f: "ziar-advertorial-300x250.jpg", w: 300, h: 250, unde: "Advertorial — lângă articole (300×250)" },
  { f: "ziar-comunicat-300x250.jpg", w: 300, h: 250, unde: "Comunicat de presă — lângă articole (300×250)" },
  { f: "ziar-lans-300x250.jpg", w: 300, h: 250, unde: "Lansare / deschidere — lângă articole (300×250)" },
  { f: "ziar-ev-300x250.jpg", w: 300, h: 250, unde: "Eveniment — lângă articole (300×250)" },
  { f: "ziar-link-300x250.jpg", w: 300, h: 250, unde: "Articol cu link către site — lângă articole (300×250)" },
  { f: "ziar-prez-300x250.jpg", w: 300, h: 250, unde: "Prezentare de firmă — lângă articole (300×250)" },
  { f: "ziar-728x90.jpg", w: 728, h: 90, unde: "Advertorial — sus pe pagină (728×90)" },
  { f: "ziar-comunicat-728x90.jpg", w: 728, h: 90, unde: "Comunicat de presă — sus pe pagină (728×90)" },
  { f: "ziar-160x600.jpg", w: 160, h: 600, unde: "Pe lateral (160×600)" },
  { f: "ziar-320x50.png", w: 320, h: 50, unde: "Pe telefon (320×50)" },
];

const IMAGINI_ZIAR = [
  { f: "ziar-advertorial-patrat.jpg", unde: "Advertorial — postare (pătrat)" },
  { f: "ziar-comunicat-patrat.jpg", unde: "Comunicat de presă — postare (pătrat)" },
  { f: "ziar-firma-patrat.jpg", unde: "Firma ta în ziarul județului — postare (pătrat)" },
  { f: "ziar-lans-patrat.jpg", unde: "Lansare / deschidere — postare (pătrat)" },
  { f: "ziar-ev-patrat.jpg", unde: "Eveniment — postare (pătrat)" },
  { f: "ziar-link-patrat.jpg", unde: "Articol cu link către site — postare (pătrat)" },
  { f: "ziar-prez-patrat.jpg", unde: "Prezentare de firmă — postare (pătrat)" },
  { f: "ziar-story.jpg", unde: "Advertorial — Story / TikTok (vertical)" },
  { f: "ziar-comunicat-story.jpg", unde: "Comunicat de presă — Story / TikTok (vertical)" },
];

const IMAGINI = [
  { f: "postare-patrat.jpg", unde: "Postare Facebook / Instagram (pătrat)" },
  { f: "postare-story.jpg", unde: "Story / TikTok (vertical)" },
];

/**
 * Materialele partenerului (lib/afiliati.ts): distribuire cu un click,
 * texte gata scrise cu linkul lui inclus, bannere cu cod de copiat si
 * imagini de descarcat. Cu cat e mai usor, cu atat distribuie mai mult.
 */
export function KitPartener({
  link,
  site,
  faq = [],
  prezentare,
}: {
  link: string;
  site: string;
  faq?: { q: string; a: string }[];
  prezentare?: string;
}) {
  const [copiat, setCopiat] = useState("");
  const copiaza = async (cheie: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiat(cheie);
      setTimeout(() => setCopiat(""), 2000);
    } catch {
      /* browserul nu permite — textul ramane vizibil pentru copiere manuala */
    }
  };

  // 20.12.2026 (owner: „să arate toată oferta… totul predefinit") — textele spun oferta întreagă,
  // cu aceleași fapte ca pe /oferta-500.
  const oferta = `✅ un articol despre firma ta, publicat în 50 de ziare online din toată țara\n✅ distribuit pe 46 de pagini de Facebook\n✅ publicat în 12 ore lucrătoare\n✅ raport în timp real, cu linkul fiecărui articol\n✅ articolele și linkurile către site-ul tău rămân permanent\n✅ promovare plătită pe Facebook inclusă\n💰 500 lei, preț final, cu cardul sau prin ordin de plată`;
  const postare = `Vrei ca afacerea ta să apară în presă? 📰\nCu MediaExpres, un singur articol ajunge în 50 de ziare online:\n\n${oferta}\n\n👉 Detalii și comandă: ${link}`;
  const mesaj = `Bună! Un sfat pentru vizibilitatea afacerii tale: MediaExpres îți publică un articol în 50 de ziare online.\n\n${oferta}\n\nDetalii și comandă aici: ${link}`;
  const emailSubiect = "Firma ta în 50 de ziare online, cu un singur articol";
  const scurt = `Firma ta în 50 de ziare online, cu un singur articol. 📰\n500 lei, publicat în 12 ore lucrătoare, cu raport cu toate linkurile.\n👉 ${link}`;
  const emailText = `Subiect: ${emailSubiect}\n\nBună ziua,\n\nVă scriu cu o recomandare pentru vizibilitatea firmei dumneavoastră: MediaExpres publică un articol despre afacerea dumneavoastră în 50 de ziare online.\n\n${oferta}\n\nDetalii și comandă: ${link}\n\nCu stimă,`;
  // Facebook și LinkedIn nu lasă niciun site să completeze textul postării: îl copiem noi
  // în clipboard la apăsarea butonului, iar partenerul doar îl lipește.
  const distribuie = async (cheie: string, url: string) => {
    await copiaza(cheie, postare);
    window.open(url, "_blank", "noopener");
  };

  const buton =
    "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90";

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Distribuie cu un click</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a className={`${buton} bg-[#25D366]`} target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(mesaj)}`}>
            Trimite pe WhatsApp
          </a>
          <button
            className={`${buton} bg-[#1877F2]`}
            onClick={() => distribuie("fb", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`)}
          >
            Postează pe Facebook
          </button>
          <button
            className={`${buton} bg-[#0A66C2]`}
            onClick={() => distribuie("li", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`)}
          >
            Postează pe LinkedIn
          </button>
          <a
            className={`${buton} bg-slate-600`}
            href={`mailto:?subject=${encodeURIComponent(emailSubiect)}&body=${encodeURIComponent(mesaj)}`}
          >
            Trimite pe email
          </a>
          <button className={`${buton} bg-brand-navy`} onClick={() => copiaza("link", link)}>
            {copiat === "link" ? "Copiat ✓" : "Copiază linkul"}
          </button>
        </div>
        {(copiat === "fb" || copiat === "li") && (
          <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
            Textul postării a fost copiat. În fereastra deschisă, lipiți-l în postare (apăsați lung și „Lipește”, sau Ctrl+V).
          </p>
        )}
        <p className="mt-3 text-xs text-slate-500">
          WhatsApp și emailul se deschid cu mesajul gata scris. La Facebook și LinkedIn textul se copiază singur, iar
          dumneavoastră doar îl lipiți în postare: rețelele nu lasă textul să fie completat din afară.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Texte gata scrise (linkul tău e deja inclus)</p>
        {[
          { k: "postare", t: "Postare pentru Facebook / Instagram / LinkedIn", v: postare },
          { k: "scurt", t: "Descriere scurtă pentru Reel, Story sau TikTok", v: scurt },
          { k: "mesaj", t: "Mesaj pentru clienții tăi (WhatsApp)", v: mesaj },
          { k: "email", t: "Email pentru clienții tăi", v: emailText },
        ].map((x) => (
          <div key={x.k} className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{x.t}</p>
            <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{x.v}</p>
            <button className="mt-2 text-sm font-semibold text-brand-red" onClick={() => copiaza(x.k, x.v)}>
              {copiat === x.k ? "Copiat ✓" : "Copiază textul"}
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Texte pe domenii</p>
        <p className="mt-1 text-sm text-slate-600">Alegeți textul potrivit clientului căruia îi scrieți. Linkul dumneavoastră e deja inclus.</p>
        {DOMENII.map((d) => (
          <details key={d.k} className="mt-3 rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-semibold text-brand-navy">{d.t}</summary>
            <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{d.v(link)}</p>
            <button className="mt-2 text-sm font-semibold text-brand-red" onClick={() => copiaza(d.k, d.v(link))}>
              {copiat === d.k ? "Copiat ✓" : "Copiază textul"}
            </button>
          </details>
        ))}
      </div>

      {faq.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="font-semibold text-brand-navy">Ce întreabă clienții și ce le răspundeți</p>
          <p className="mt-1 text-sm text-slate-600">
            Nu trebuie să răspundeți dumneavoastră la tot: toate răspunsurile sunt și pe pagina ofertei, unde duce linkul.
            Dacă vă întreabă totuși cineva, copiați răspunsul.
          </p>
          {faq.map((f, i) => (
            <details key={f.q} className="mt-3 rounded-lg border border-slate-200 p-3">
              <summary className="cursor-pointer text-sm font-semibold text-brand-navy">{f.q}</summary>
              <p className="mt-2 text-sm text-slate-700">{f.a}</p>
              <button className="mt-2 text-sm font-semibold text-brand-red" onClick={() => copiaza(`faq${i}`, f.a)}>
                {copiat === `faq${i}` ? "Copiat ✓" : "Copiază răspunsul"}
              </button>
            </details>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">De arătat clientului</p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
          <a className="rounded-lg border border-slate-300 px-4 py-2 text-brand-navy" href={RAPORT_EXEMPLU} target="_blank" rel="noopener">
            Un raport real, cu toate linkurile
          </a>
          <a className="rounded-lg border border-slate-300 px-4 py-2 text-brand-navy" href="/exemple" target="_blank" rel="noopener">
            Exemple de articole publicate
          </a>
          {prezentare && (
            <a className="rounded-lg border border-slate-300 px-4 py-2 text-brand-navy" href={prezentare} target="_blank" rel="noopener">
              Prezentarea ofertei, pe o pagină (PDF)
            </a>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Clipuri video pentru Reel, Story și TikTok</p>
        <p className="mt-1 text-sm text-slate-600">
          Descărcați clipul, postați-l și lipiți în descriere textul de mai jos, cu linkul dumneavoastră. Linkul nu se
          poate pune în clip, deci descrierea e cea care vă aduce comisionul.
        </p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {CLIPURI.map((c) => (
            <div key={c.f}>
              <video
                controls
                preload="none"
                playsInline
                poster={`/parteneri/kit/${c.f}.jpg`}
                className="w-full max-w-[240px] rounded-lg border border-slate-200 bg-black"
              >
                <source src={`/parteneri/kit/${c.f}.mp4`} type="video/mp4" />
              </video>
              <p className="mt-2 text-xs text-slate-500">{c.unde}</p>
              <a className="text-sm font-semibold text-brand-red" href={`/parteneri/kit/${c.f}.mp4`} download>
                Descarcă clipul
              </a>
            </div>
          ))}
        </div>
        <button className="mt-4 text-sm font-semibold text-brand-red" onClick={() => copiaza("clip", scurt)}>
          {copiat === "clip" ? "Text copiat ✓" : "Copiază textul pentru descriere (cu linkul tău)"}
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Bannere pentru site sau blog</p>
        <p className="mt-1 text-sm text-slate-600">Copiezi codul și îl lipești pe site. Bannerul duce la linkul tău.</p>
        <div className="mt-4 space-y-6">
          {BANNERE.map((b) => {
            const cod = `<a href="${link}" target="_blank" rel="noopener"><img src="${site}/parteneri/kit/${b.f}" width="${b.w}" height="${b.h}" alt="Firma ta în 50 de ziare — MediaExpres" /></a>`;
            return (
              <div key={b.f}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{b.unde}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/parteneri/kit/${b.f}`} width={b.w} height={b.h} alt="" className="mt-2 max-w-full h-auto" />
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
                  <button className="text-brand-red" onClick={() => copiaza(b.f, cod)}>
                    {copiat === b.f ? "Cod copiat ✓" : "Copiază codul pentru site"}
                  </button>
                  <a className="text-brand-navy underline" href={`/parteneri/kit/${b.f}`} download>
                    Descarcă imaginea
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>


      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Bannere pentru un singur ziar (advertorial, comunicat de presă, lansare, eveniment, articol cu link)</p>
        <p className="mt-1 text-sm text-slate-600">
          Pentru clienții care vor doar ziarul din orașul lor, de la 200 de lei. Bannerul duce la linkul tău cu ziare la alegere.
        </p>
        <div className="mt-4 space-y-6">
          {BANNERE_ZIAR.map((b) => {
            const cod = `<a href="${link}?la=ziare" target="_blank" rel="noopener"><img src="${site}/parteneri/kit/${b.f}" width="${b.w}" height="${b.h}" alt="Advertorial în ziarul orașului tău — MediaExpres" /></a>`;
            return (
              <div key={b.f}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{b.unde}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/parteneri/kit/${b.f}`} width={b.w} height={b.h} alt="" className="mt-2 max-w-full h-auto" />
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
                  <button className="text-brand-red" onClick={() => copiaza(b.f, cod)}>
                    {copiat === b.f ? "Cod copiat ✓" : "Copiază codul pentru site"}
                  </button>
                  <a className="text-brand-navy underline" href={`/parteneri/kit/${b.f}`} download>
                    Descarcă imaginea
                  </a>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-6 text-sm font-semibold text-brand-navy">Imagini pentru postări</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {IMAGINI_ZIAR.map((i) => (
            <div key={i.f}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/parteneri/kit/${i.f}`} alt="" className="max-h-72 rounded-lg border border-slate-200" />
              <p className="mt-2 text-xs text-slate-500">{i.unde}</p>
              <a className="text-sm font-semibold text-brand-red" href={`/parteneri/kit/${i.f}`} download>
                Descarcă imaginea
              </a>
            </div>
          ))}
        </div>
        <button className="mt-4 text-sm font-semibold text-brand-red" onClick={() => copiaza("linkziar", `${link}?la=ziare`)}>
          {copiat === "linkziar" ? "Link copiat ✓" : "Copiază linkul pentru postare (ziare la alegere)"}
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-semibold text-brand-navy">Imagini pentru postări</p>
        <p className="mt-1 text-sm text-slate-600">Le descarci și le postezi împreună cu textul de mai sus.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {IMAGINI.map((i) => (
            <div key={i.f}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/parteneri/kit/${i.f}`} alt="" className="max-h-72 rounded-lg border border-slate-200" />
              <p className="mt-2 text-xs text-slate-500">{i.unde}</p>
              <a className="text-sm font-semibold text-brand-red" href={`/parteneri/kit/${i.f}`} download>
                Descarcă imaginea
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
