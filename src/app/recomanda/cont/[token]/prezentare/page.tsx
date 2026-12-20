import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { afiliatDupaToken } from "@/lib/afiliati";
import { findPackageById } from "@/data/packages";
import { SITE } from "@/data/site";
import { Tipareste } from "../cartonas/Tipareste";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prezentarea ofertei", robots: { index: false, follow: false } };

const PUNCTE = [
  ["50 de ziare online", "41 locale, câte unul pe județ, și 9 naționale. Un singur articol, rescris pentru fiecare ziar."],
  ["46 de pagini de Facebook", "Articolul e distribuit și pe paginile de Facebook ale ziarelor."],
  ["12 ore lucrătoare", "Publicare rapidă sau, la cerere, întinsă pe mai multe zile."],
  ["Raport în timp real", "Un link cu fiecare articol publicat, pe care îl poți arăta oricui."],
  ["Rămâne permanent", "Articolele și linkurile către site-ul tău nu expiră și nu se șterg."],
  ["Promovare inclusă", "Postarea cu articolul tău e promovată plătit pe Facebook."],
];

/**
 * 20.12.2026 (owner: „implementează toate ideile") — prezentarea ofertei pe o pagină, cu linkul și
 * codul QR ale partenerului. Se tipărește sau se salvează ca PDF și se atașează la oferte.
 * Spune doar ce scrie și pe /oferta-500.
 */
export default async function PrezentarePartener({ params }: { params: { token: string } }) {
  const a = await afiliatDupaToken(params.token).catch(() => null);
  if (!a) notFound();
  const link = `${SITE.url}/p/${a.cod}`;
  const qr = await QRCode.toString(link, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const pret = findPackageById("promo-50")?.price ?? 500;

  return (
    <section className="bg-white">
      <style>{`@media print { header, footer, nav, .print\\:hidden, [class*="fixed"] { display: none !important; } @page { size: A4; margin: 12mm; } body { background: #fff !important; } }`}</style>
      <div className="container max-w-3xl py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-sm text-slate-600">
            Apăsați „Tipărește” și alegeți „Salvează ca PDF”, apoi atașați fișierul la ofertele către clienți.
          </p>
          <div className="flex gap-2">
            <Tipareste />
            <Link href={`/recomanda/cont/${params.token}`} className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-brand-navy">
              Înapoi în cont
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border-2 border-brand-navy p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-red">Publicitate în presă</p>
          <h1 className="mt-2 font-serif text-4xl font-bold leading-tight text-brand-navy">Firma ta în 50 de ziare online, cu un singur articol</h1>
          <p className="mt-3 text-lg text-slate-700">
            Trimiți textul și pozele, iar articolul despre afacerea ta apare în presa locală și națională din toată țara.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {PUNCTE.map(([t, d]) => (
              <div key={t} className="rounded-lg bg-slate-50 p-4" style={{ breakInside: "avoid" }}>
                <p className="font-semibold text-brand-navy">✓ {t}</p>
                <p className="mt-1 text-sm text-slate-700">{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-6 rounded-xl bg-brand-navy p-6 text-white" style={{ breakInside: "avoid" }}>
            <div className="h-32 w-32 shrink-0 rounded-lg bg-white p-2 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <div>
              <p className="font-serif text-3xl font-bold">{pret} lei</p>
              <p className="text-sm text-white/85">preț final, cu cardul sau prin ordin de plată, cu factură</p>
              <p className="mt-3 font-semibold">Scanează codul sau intră pe:</p>
              <p className="break-all text-sm">{link.replace(/^https?:\/\//, "")}</p>
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Un articol în presă aduce prezență, nu garantează vizitatori sau vânzări. Conținutul trebuie să fie comercial și legal.
          </p>
        </div>
      </div>
    </section>
  );
}
