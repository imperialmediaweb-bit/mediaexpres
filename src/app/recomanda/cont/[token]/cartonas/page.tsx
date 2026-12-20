import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { afiliatDupaToken } from "@/lib/afiliati";
import { findPackageById } from "@/data/packages";
import { SITE } from "@/data/site";
import { Tipareste } from "./Tipareste";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cartonașe cu cod QR", robots: { index: false, follow: false } };

/**
 * 20.12.2026 (owner: „stickere… dă-mi") — cartonașe de tipărit pentru partener:
 * codul QR duce la linkul lui (/p/<cod>), deci clientul care îl scanează și
 * comandă îi este atribuit ca la orice clic pe link. O foaie A4 = un afiș mic
 * de pus la vedere + 8 cartonașe de tăiat.
 */
export default async function CartonasPartener({ params }: { params: { token: string } }) {
  const a = await afiliatDupaToken(params.token).catch(() => null);
  if (!a) notFound();
  const link = `${SITE.url}/p/${a.cod}`;
  const qr = await QRCode.toString(link, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const pret = findPackageById("promo-50")?.price ?? 500;
  const adresa = link.replace(/^https?:\/\//, "");
  const Qr = ({ className }: { className: string }) => <div className={className} dangerouslySetInnerHTML={{ __html: qr }} />;

  return (
    <section className="bg-white">
      {/* La tipărire rămân doar cartonașele: fără antetul, subsolul și butoanele site-ului. */}
      <style>{`@media print { header, footer, nav, .print\\:hidden, [class*="fixed"] { display: none !important; } @page { size: A4; margin: 10mm; } body { background: #fff !important; } }`}</style>
      <div className="container max-w-3xl py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-red">Cont de partener</p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-brand-navy">Cartonașe cu codul dumneavoastră QR</h1>
            <p className="mt-1 text-sm text-slate-600">
              Tipăriți foaia, tăiați cartonașele și lăsați-le clienților. Cine scanează codul și comandă vă este atribuit,
              ca la un clic pe link.
            </p>
          </div>
          <div className="flex gap-2">
            <Tipareste />
            <Link href={`/recomanda/cont/${params.token}`} className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-brand-navy">
              Înapoi în cont
            </Link>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-6 rounded-2xl border-2 border-brand-navy p-6">
          <Qr className="h-40 w-40 shrink-0 [&>svg]:h-full [&>svg]:w-full" />
          <div>
            <p className="font-serif text-2xl font-bold leading-tight text-brand-navy">Firma ta în 50 de ziare online</p>
            <p className="mt-2 text-slate-700">Un articol publicat în 50 de ziare din toată țara, cu raport cu toate linkurile.</p>
            <p className="mt-2 text-xl font-bold text-brand-red">{pret} lei</p>
            <p className="mt-2 text-sm text-slate-600">Scanează codul sau intră pe {adresa}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border border-dashed border-slate-400 p-3" style={{ breakInside: "avoid" }}>
              <Qr className="h-20 w-20 shrink-0 [&>svg]:h-full [&>svg]:w-full" />
              <div className="min-w-0">
                <p className="font-serif text-sm font-bold leading-tight text-brand-navy">Firma ta în 50 de ziare online</p>
                <p className="text-sm font-bold text-brand-red">{pret} lei</p>
                <p className="break-all text-[10px] text-slate-600">{adresa}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
