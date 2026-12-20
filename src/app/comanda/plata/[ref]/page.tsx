import { cuReducere } from "@/lib/reseller";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { idDinRaportToken, raportToken } from "@/lib/raport-link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { findPackageById } from "@/data/packages";
import { SITE } from "@/data/site";
import { DateFirma } from "@/components/DateFirma";
import { gasesteComanda } from "@/lib/comanda-ref";
import { waLink } from "@/lib/whatsapp";
import { ARTICOL_DUPA_PLATA } from "@/lib/content-policy";
import { PlataAlegere } from "./PlataAlegere";
import { OfferChatBubble } from "@/components/OfferChatBubble";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Alege cum plătești",
  robots: { index: false, follow: false },
};

/**
 * 17.10.2026 — pasul de dupa formular. Comanda (articol, poze, firma
 * verificata la ANAF) e deja salvata; aici omul alege doar cum plateste.
 * Acelasi link pleaca si pe email, ca sa poata reveni oricand.
 */
export default async function PlataPage({
  params,
  searchParams,
}: {
  params: { ref: string };
  searchParams: { platit?: string; raport?: string };
}) {
  const row = await gasesteComanda(params.ref);
  // Dupa plata cu cardul, webhookul muta comanda pe sesiunea Stripe — referinta
  // nu mai exista. Intoarcerea din Stripe (?platit=1) arata confirmarea.
  if (!row && searchParams.platit !== "1") notFound();

  // 12.11.2026 — linkul raportului pe mediaexpress.ro, din momentul comenzii.
  const tokRaport = row
    ? raportToken(row.id)
    : searchParams.raport && idDinRaportToken(searchParams.raport)
      ? searchParams.raport
      : null;

  if (!row || row.status !== "pending_payment") {
    return (
      <div className="bg-slate-50">
        <section className="container max-w-2xl py-16 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h1 className="mt-4 font-serif text-3xl font-bold text-brand-navy">Plata a fost primită</h1>
          <p className="mx-auto mt-2 max-w-lg font-semibold text-slate-800">
            Mulțumim! Comanda este completă, nu mai trebuie să faceți nimic.
          </p>
          <div className="mx-auto mt-6 max-w-lg rounded-xl border border-slate-200 bg-white p-5 text-left">
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-navy">Ce urmează</h2>
            <ol className="mt-3 space-y-3 text-sm text-slate-700">
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">1</span><span>În câteva minute primiți pe email <strong>confirmarea comenzii și factura</strong>.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">2</span><span>Publicăm articolul în maximum <strong>12 ore lucrătoare</strong>.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">3</span><span>Urmăriți publicarea <strong>în timp real</strong>, din linkul de mai jos (îl primiți și pe email).</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">4</span><span>La final primiți <strong>raportul</strong> cu toate articolele și linkurile.</span></li>
            </ol>
          </div>
          {tokRaport && (
            <div className="mx-auto mt-6 max-w-lg rounded-xl border border-slate-200 bg-white p-4">
              <a
                href={`/raport/${tokRaport}`}
                className="inline-block rounded-lg bg-[#E4002B] px-6 py-3 text-sm font-semibold text-white"
              >
                Urmărește publicarea în timp real
              </a>
              <p className="mt-2 break-all text-xs text-slate-500">
                Linkul tău de raport (permanent): {SITE.url}/raport/{tokRaport}
              </p>
            </div>
          )}
          <p className="mt-6 text-sm text-slate-500">
            Aveți o întrebare? Scrieți-ne pe WhatsApp la <strong className="text-brand-navy">{SITE.phone}</strong> sau în chatul live.
          </p>
        </section>
        <OfferChatBubble />
      </div>
    );
  }

  const pkg = findPackageById(row.packageId);
  if (!pkg) notFound();
  // 20.12.2026 — conturile de reseller plătesc prețul cu reducerea treptei lor (lib/reseller.ts).
  const pret = cuReducere(pkg.price, row.resellerDiscount);
  const cui = row.companyCui || row.cui || "";
  const wa = waLink(
    SITE.phone,
    `Bună ziua, am trimis comanda pentru ${pkg.name} (${pret} lei), firma ${row.companyName || ""}. Am o întrebare despre plată.`,
  );

  return (
    <div className="bg-slate-50">
      <section className="bg-brand-navy text-white">
        <div className="container max-w-3xl py-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
          <h1 className="mt-3 font-serif text-3xl font-bold md:text-4xl">Comanda ta a fost primită</h1>
          <p className="mx-auto mt-2 max-w-xl text-white/85">
            {row.paymentMethod === "op"
              ? "Nu mai completa formularul încă o dată. Mai jos vezi pașii următori."
              : "Nu mai completa formularul încă o dată. Ultimul pas: alege cum plătești, iar documentele le primești automat pe email."}
          </p>
        </div>
      </section>

      <section className="container max-w-3xl py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-slate-500">Pachet</dt>
            <dd className="font-semibold text-brand-navy">{pkg.name}{row.ziareAlese ? ` — ${row.ziareAlese}` : ""}</dd>
            <dt className="text-slate-500">Firma</dt>
            <dd className="font-semibold text-brand-navy">{row.companyName}{cui ? `, CUI ${cui}` : ""}</dd>
            <dt className="text-slate-500">Articol</dt>
            <dd className="text-brand-navy">{row.body === ARTICOL_DUPA_PLATA ? "îl trimiți după plată, din linkul primit pe email" : row.title}</dd>
            <dt className="text-slate-500">Total</dt>
            <dd className="text-lg font-bold text-brand-red">{pret.toLocaleString("ro")} lei{row.resellerDiscount ? ` (preț de reseller, −${row.resellerDiscount}%)` : ""} <span className="text-xs font-normal text-slate-500">— preț final, fără TVA (firma nu e plătitoare)</span></dd>
          </dl>
        </div>

        <PlataAlegere
          refComanda={params.ref}
          price={pret}
          opAles={row.paymentMethod === "op"}
          waHref={wa || "#"}
          iban={SITE.billing.iban}
          beneficiar={SITE.billing.company}
          banca={SITE.billing.bank}
          areDovada={Boolean(row.paymentProof)}
        />

        <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Nu publicăm în 12 ore lucrătoare de la plată? Îți dăm toți banii înapoi.
        </p>

        <DateFirma className="mt-8" />
      </section>
      <OfferChatBubble />
    </div>
  );
}
