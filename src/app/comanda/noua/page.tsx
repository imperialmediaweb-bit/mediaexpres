import { auth } from "@/auth";
import { cuReducere, reducereComandaNoua, resellerActiv } from "@/lib/reseller";
import { OfferChatBubble } from "@/components/OfferChatBubble";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileText, CreditCard, Newspaper } from "lucide-react";
import { findPackageById } from "@/data/packages";
import { SITE } from "@/data/site";
import { DateFirma } from "@/components/DateFirma";
import { ComandaForm } from "./ComandaForm";

export const metadata: Metadata = {
  title: "Comandă",
  robots: { index: false, follow: false },
};

/**
 * 17.10.2026 — comanda in ordinea fireasca pentru o firma: intai ce publici
 * (articolul, pozele, firma), abia apoi plata — card, OP sau WhatsApp, pe
 * /comanda/plata/[ref]. Inainte, butonul ducea direct la card si omul platea
 * pe o promisiune; 5 din 5 au ajuns la card intr-o saptamana si n-au platit.
 */
export default async function ComandaNouaPage({
  searchParams,
}: {
  searchParams: { pachet?: string; email?: string; alegere?: string; reseller?: string };
}) {
  const pkg = findPackageById(searchParams.pachet || "promo-50");
  if (!pkg || pkg.currency === "EUR") notFound();

  // 20.12.2026 — agenția logată vede (și plătește) prețul de reseller; treptele sunt în lib/reseller.ts.
  let reducere = 0;
  let emailCont = "";
  try {
    emailCont = (await auth())?.user?.email?.toLowerCase() || "";
    if (emailCont && (await resellerActiv(emailCont))) reducere = await reducereComandaNoua(emailCont);
  } catch {
    /* fără sesiune sau fără bază: prețul obișnuit */
  }
  const pret = cuReducere(pkg.price, reducere);

  const steps = [
    { icon: FileText, title: "1. Completezi comanda", text: "Firma (o căutăm după CUI), articolul și pozele. Fără nicio plată acum." },
    { icon: CreditCard, title: "2. Alegi cum plătești", text: "Card, ordin de plată sau WhatsApp. Factura (sau proforma, la OP) vine automat pe email." },
    { icon: Newspaper, title: "3. Publicăm în 12 ore", text: "Pe toate ziarele, și primești raportul cu toate linkurile." },
  ];

  return (
    <div className="bg-slate-50">
      <section className="bg-brand-navy text-white">
        {/* 30.11.2026 — pe telefon antetul e scurt, ca emailul sa fie in primul ecran. */}
        <div className="container py-4 text-center sm:py-10">
          <h1 className="font-serif text-2xl font-bold md:text-4xl">Comandă</h1>
          <p className="mx-auto mt-1 max-w-2xl text-sm text-white/85 sm:mt-3 sm:text-base">
            {pkg.name} — <strong className="text-brand-gold">{pret.toLocaleString("ro")} lei</strong>
            {reducere ? ` (preț de reseller, −${reducere}% din ${pkg.price.toLocaleString("ro")} lei)` : ", preț final"}.
            Completezi comanda, apoi alegi cum plătești.
          </p>
        </div>
      </section>

      <section className="container max-w-3xl py-4 sm:py-8">
        {/* 30.11.2026 — cele 3 casute cu pasii ocupau tot primul ecran pe telefon
            (nimeni venit din reclama n-a scris emailul in 3 zile): doar pe ecrane mari. */}
        <div className="hidden gap-4 sm:grid sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-4">
              <Icon className="h-5 w-5 text-brand-red" />
              <p className="mt-2 font-serif text-sm font-bold text-brand-navy">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>

        {reducere > 0 && (
          <p className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 sm:mt-8">
            Comanzi din contul de reseller <strong>{emailCont}</strong>: plătești{" "}
            <strong>{pret.toLocaleString("ro")} lei</strong> în loc de {pkg.price.toLocaleString("ro")} lei. Reducerea se
            aplică doar dacă lași la email adresa contului.
          </p>
        )}
        <div className="sm:mt-8">
          <ComandaForm
            packageId={pkg.id}
            price={pret}
            isCasino={pkg.category === "casino"}
            initialEmail={searchParams.email || (reducere ? emailCont : "")}
            initialAlegere={searchParams.alegere || ""}
            initialReseller={searchParams.reseller === "1"}
          />
        </div>

        <DateFirma className="mt-8" />

        <p className="mt-8 text-center text-sm text-slate-500">
          Preferi să ne trimiți totul pe WhatsApp? Scrie-ne la{" "}
          <strong className="text-brand-navy">{SITE.phone}</strong>.
        </p>
      </section>
      {/* 24.11.2026 — chatul (dovada, intrebari, „vorbește cu un om" sau WhatsApp) si aici. */}
      <OfferChatBubble compact />
    </div>
  );
}
