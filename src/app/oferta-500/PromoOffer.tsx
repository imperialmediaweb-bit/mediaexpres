"use client";

import { CreditCard, RefreshCw, ChevronDown, Newspaper, MessageCircle, ShieldCheck, Loader2 } from "lucide-react";
import { PORTOFOLIU } from "@/data/portfolio";
import { trackPixelEvent } from "@/components/analytics/MetaPixel";
import { trackGaEvent } from "@/components/analytics/GoogleAnalytics";
import { SITE } from "@/data/site";
import { useSursaWhatsApp } from "@/hooks/useSursaWhatsApp";
import { FormError } from "@/components/forms/FormError";
// Preturile, alegerea (cazino / lunar) si drumul spre Stripe stau intr-un
// singur modul, folosit de toate butoanele de comanda din pagina si de bara
// fixa de jos. Vezi comentariul din 13.09.2026 de acolo.
import { setSelection, useComandaPromo } from "@/components/comanda/comanda-promo";

// 12.09.2026 — direct la plata. Intre 8 si 12 septembrie, dupa click pe
// „Comanda acum" aparea un pas cu email obligatoriu si declaratia de
// continut in caseta galbena. Rezultatul: 27 de oameni au apasat butonul,
// zero au platit, zero au scris pe WhatsApp — inainte era o comanda pe zi.
// Emailul il cere Stripe oricum; declaratia se bifeaza la trimiterea
// articolului (formularul de dupa plata o are), inainte de publicare.
export function PromoOffer({ showPrice = true }: { showPrice?: boolean }) {
  const { start, loading, error, offer, isCasino, monthly } = useComandaPromo();

  // Mesajul pre-scris E comanda: ii spune omului exact ce sa trimita, ca
  // prima lui interactiune pe WhatsApp sa fie o comanda completa, nu un
  // "buna ziua" dupa care il intrebam noi de toate. Acelasi link apare pe
  // AMBELE ecrane — si inainte, si dupa "Comanda acum": cine prefera
  // WhatsApp nu trebuie sa descopere asta abia la pasul de plata.
  // Ultima linie spune de unde a venit omul (Google, Facebook) — asa aflam
  // si pentru leadurile de pe WhatsApp care reclama a adus comanda.
  const propozitieSursa = useSursaWhatsApp();
  // 29.09.2026 — mesajul era o lista („Vă trimit: 1. CUI, adresă 2. Articolul
  // 3. Pozele"): cine voia doar sa intrebe nu avea datele la indemana si
  // inchidea WhatsApp fara sa trimita. Pixelul vedea 9 apasari pe saptamana,
  // proprietarul primea zero mesaje. Acum e o intrebare pe care o trimite
  // oricine; datele le cerem noi in discutie. Sursa ramane la final.
  const waOrderHref = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(
    [
      `Bună ziua! Aș vrea să public un articol în cele 50 de ziare (${offer.price} lei${offer.suffix}). Cum procedăm?`,
      ...(propozitieSursa ? ["", propozitieSursa] : []),
    ].join("\n"),
  )}`;
  const trackWaOrder = () => {
    trackPixelEvent("Contact", { content_name: "Comanda pe WhatsApp din oferta" });
    trackGaEvent("begin_checkout", { value: offer.price, currency: "RON", payment_type: "whatsapp" });
  };

  return (
    <div>
      {/* O data / Lunar */}
      <div className="mx-auto flex max-w-xs overflow-hidden rounded-full border border-white/20 bg-white/5 p-1 text-sm font-semibold">
        {(
          [
            [false, "O singură dată"],
            [true, "Abonament lunar"],
          ] as [boolean, string][]
        ).map(([m, label]) => (
          <button
            key={label}
            type="button"
            onClick={() => setSelection({ monthly: m })}
            className={`flex-1 rounded-full px-4 py-3 transition ${
              monthly === m
                ? "bg-brand-gold text-brand-navy"
                : "text-white/70 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {showPrice && (
        // `data-nu-acoperi`: bulele plutitoare (chat, WhatsApp) se dau la o
        // parte cat timp caseta asta e pe ecran. Pe iPhone stateau fix peste
        // „1.500 lei" taiat si peste „500 lei" — pretul, al doilea lucru pe
        // care il cauta omul dupa titlu. Vezi src/hooks/useZonaLibera.ts.
        // 01.12.2026 (owner) — fara pret taiat: 1.500 lei nu a fost pretul
        // practicat in cele 30 de zile dinaintea ofertei (verificat in facturi).
        <div data-nu-acoperi="1" data-pret="1" className="mt-5 flex sm:mt-8 items-end justify-center gap-4">
          <div className="text-center">
            <p className="text-sm uppercase tracking-wider text-brand-gold">
              {monthly ? "Abonament lunar" : "Ofertă de intrare"}
            </p>
            <p className="font-serif text-6xl font-bold text-brand-gold md:text-7xl">
              {offer.price.toLocaleString("ro")} lei
              {offer.suffix && (
                <span className="text-2xl font-normal text-white/60 md:text-3xl">
                  {offer.suffix}
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/*
        22.09.2026 — un om a intrat si nu a inteles de ce scrie si 1.500, si
        500. Cele doua cifre stateau una langa alta cu „Pret normal" si „Acum"
        scrise mic si gri, fara sa spuna nimeni ce inseamna. Aici e o singura
        propozitie care raspunde: de ce 1.500, de ce 500, si cat iese pe ziar.
      */}
      {showPrice && !monthly && (
        <p className="mx-auto mt-4 max-w-lg text-sm text-white/75">
          Plătești o singură dată — adică{" "}
          <strong className="text-white">
            {Math.round(offer.price / 50)} lei pe ziar
          </strong>
          , pentru toate cele 50.
        </p>
      )}

      {monthly && (
        <p className="mx-auto mt-3 flex max-w-md items-center justify-center gap-2 text-sm text-white/70">
          <RefreshCw className="h-3.5 w-3.5" />
          1 articol nou pe cele 50 de ziare, în fiecare lună — cu {isCasino ? "200" : "100"} lei
          mai ieftin decât plata unică{isCasino ? "" : ", plus bannerul tău 7 zile pe toate ziarele, în fiecare lună"}. Anulezi oricând din cont.
        </p>
      )}

      {/* Colapsata prin design: ~95% dintre vizitatori nu au legatura cu
          jocurile de noroc. Desfasurata in hero, caseta ii intreba pe toti de
          cazinouri si le arata "fara rambursare" inainte de orice alt text
          despre bani — si impingea butonul de comanda sub marginea ecranului
          pe telefon. Bifata ramane obligatorie pentru cine chiar e in nisa,
          deci <details> ramane deschis dupa bifare. */}
      <details
        open={isCasino}
        className="mx-auto mt-5 max-w-md rounded-xl border border-white/15 bg-white/5 text-left"
      >
        <summary className="cursor-pointer list-none px-4 py-2.5 text-sm text-white/65 hover:text-white/90">
          Articolul e despre cazino sau pariuri? <span className="underline decoration-dotted underline-offset-2">Tarif diferit — apasă aici</span>
        </summary>
        <label className="flex cursor-pointer items-start gap-3 px-4 pb-4 pt-1">
          <input
            type="checkbox"
            checked={isCasino}
            onChange={(e) => setSelection({ isCasino: e.target.checked })}
            className="mt-0.5 h-6 w-6 shrink-0 accent-brand-gold"
          />
          <span className="text-sm text-white/80">
            Da, articolul este despre <strong className="text-white">cazino, pariuri
            sau iGaming</strong>
            <span className="mt-1 block text-white/55">
              Conținutul din această categorie are tarif de {monthly ? "800 lei/lună" : "1.000 lei"} —
              cerințe suplimentare de conformitate (ONJN, joc responsabil).
              Bifarea e obligatorie pentru articolele din nișă.
            </span>
          </span>
        </label>
      </details>

      {(
        <div className="mt-6 flex flex-col items-center gap-3">
          {/* 02.01.2027 (owner): plata cu cardul e butonul mare, articolul se
              trimite dupa. Din 134 de formulare deschise in 30 de zile s-au
              trimis 17, iar butonul de card, al doilea, avea 5 clicuri.
              Inapoi: se inverseaza cele doua butoane. */}
          <button
            type="button"
            onClick={() => (monthly ? start() : start(true))}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-red px-8 py-4 text-lg font-bold text-white shadow-xl shadow-brand-red/30 transition hover:bg-brand-red/90 disabled:opacity-60 sm:w-auto"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />}
            {loading
              ? "Se deschide..."
              : `${monthly ? "Abonează-te" : "Plătesc acum cu cardul"} — ${offer.price.toLocaleString("ro")} lei${offer.suffix}`}
          </button>
          {!monthly && (
            <>
              <p className="text-sm font-semibold text-white/85">Articolul și pozele le trimiți după plată.</p>
              <button
                type="button"
                onClick={() => start()}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-white/80 bg-white/10 px-6 py-3 text-base font-bold text-white transition hover:bg-white/20 disabled:opacity-60 sm:w-auto"
              >
                Am articolul gata — completez comanda
              </button>
            </>
          )}
          {/* Singura promisiune cu bani inapoi de pe pagina — pana acum
              existau doar mentiuni negative ("fara rambursare"). Riscul e al
              nostru si e mic: publicarea o controlam noi. Frica pe care o
              stinge e exact cea care opreste prima comanda catre un
              necunoscut. */}
          <p className="inline-flex items-center gap-1.5 text-sm text-white/75">
            <ShieldCheck className="h-4 w-4 text-brand-gold" />
            Nu publicăm în 12 ore lucrătoare? Îți dăm toți banii înapoi.
          </p>
          {/* Lista e mai jos pe pagina, dar nimeni nu stia — omul vedea pretul si
              butonul si pleca fara sa afle ca poate verifica ziarele inainte. */}
          <a
            href="#lista-ziare"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-brand-gold/60 bg-brand-gold/10 px-6 py-3 text-base font-bold text-brand-gold transition hover:border-brand-gold hover:bg-brand-gold/20 sm:w-auto"
          >
            <Newspaper className="h-5 w-5" />
            Vezi lista celor 50 de ziare
            <ChevronDown className="h-4 w-4" />
          </a>
          {/* 01.12.2026 (owner) — leadurile cer mereu „un exemplu de raport live"
              si „exemple de articole": le dam aici, inainte sa intrebe. Raportul e
              cel deja public pe /exemple (Belle Art Photography). */}
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <a
              href={PORTOFOLIU[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white/90 transition hover:border-white/50 hover:text-white"
            >
              Cum arată un articol
            </a>
            <a
              href="/raport/-_8BkF1L410hb2oFATe9uA4n06SppLAz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white/90 transition hover:border-white/50 hover:text-white"
            >
              Cum arată un raport
            </a>
          </div>
          <a
            href={waOrderHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={trackWaOrder}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/25 px-6 py-2.5 text-sm font-semibold text-white/85 transition hover:border-white/50 hover:text-white sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" />
            Comandă pe WhatsApp
          </a>
          {/*
            Acelasi drum spre raspunsuri si AICI, in momentul deciziei. Sus e
            pentru cine citeste pagina de la inceput; asta e pentru cine a
            derulat direct la pret si sta cu degetul pe buton, dar vrea sa mai
            verifice ceva inainte sa plateasca.

            Scria „ce trafic au ziarele, ce nu promitem" — sub butonul de
            comanda, in secunda deciziei. Cine nu se gandise la trafic afla
            de la noi ca e ceva de verificat. Cifrele raman pe pagina, la
            #detalii; de aici trimitem la intrebari, unde le gaseste cine le
            cauta, fara sa le fluturam in fata celui care nu le cauta.
          */}
          <a
            href="#intrebari"
            className="text-xs font-medium text-white/60 underline underline-offset-4 transition hover:text-white/90"
          >
            Ai o întrebare înainte să comanzi? Răspunsurile, mai jos ↓
          </a>
        </div>
      )}
      {/* Ce se intampla DUPA plata, spus inainte de plata. Un lead a scris pe
          WhatsApp: "se cere plata, dar informatii despre articol nimic" —
          fluxul exista, dar omul nu-l vedea nicaieri si pleca. */}
      {/* 01.12.2026 (owner: pagina mai scurta, fara repetitii) — pasii stau
          stransi intr-un acordeon si apar o singura data (in hero). */}
      {showPrice && (
      <details className="group mt-5 rounded-xl border border-white/15 bg-white/5 p-4 text-left">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold uppercase tracking-wider text-brand-gold">
          {monthly ? "Ce se întâmplă după plată" : "Cum comanzi — 4 pași"}
          <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
        </summary>
        <ol className="mt-2 space-y-1.5 text-sm text-white/85">
          <li>
            <strong className="text-white">1.</strong>{" "}
            {monthly ? (
              <>Ești dus la plata cu cardul, apoi la formularul unde trimiți articolul și până la 5 poze.</>
            ) : (
              <>
                Completezi comanda: <strong className="text-white">firma</strong> (o găsim
                după CUI), <strong className="text-white">articolul</strong> și pozele.
                Abia apoi alegi cum plătești — <strong className="text-white">card</strong>,{" "}
                <strong className="text-white">ordin de plată</strong> sau WhatsApp. Factura
                fiscală vine automat pe email.
              </>
            )}
          </li>
          <li>
            <strong className="text-white">2.</strong> Nu ai articol scris?{" "}
            <strong className="text-white">Îl scriem noi</strong> — ne dai site-ul
            firmei și 1–2 propoziții. Îl citești și îl poți modifica înainte de
            publicare.
          </li>
          <li>
            <strong className="text-white">3.</strong> Publicăm în maximum 12 ore
            lucrătoare, pe toate ziarele, și promovăm postarea 3 zile pe Facebook,
            pe ziarul ales de tine. Comanda făcută seara sau în weekend se
            publică a doua zi lucrătoare.{" "}
            <span className="text-white/60">
              (La plata prin OP, cronometrul pornește după ce confirmăm încasarea în
              extras — câteva ore lucrătoare, în funcție de bancă.)
            </span>
          </li>
          <li>
            <strong className="text-white">4.</strong> Primești pe email lista cu toate
            cele 50 de linkuri, în PDF și Excel — documentul pe care îl trimiți
            mai departe.{" "}
            <span className="text-white/60">
              Factura fiscală vine automat pe email, indiferent cum plătești.
            </span>
          </li>
        </ol>
        <p className="mt-3 border-t border-white/10 pt-3 text-sm text-white/85">
          <strong className="text-white">Linkuri:</strong> normale (dofollow) sau, dacă vrei, marcate{" "}
          <code>rel=&quot;sponsored&quot;</code>, cum recomandă Google pentru articolele
          plătite. Alegi în formularul de comandă.
        </p>
      </details>
      )}

    </div>
  );
}
