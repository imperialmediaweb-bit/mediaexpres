import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  afiliatDupaToken,
  comenziAfiliat,
  voucherePartener,
  comisionPrimulClient,
  COD_CREDIT_COMANDA,
  COMANDA_INTREAGA_LEI,
  COMISION_PROCENT_MIC,
} from "@/lib/afiliati";
import { findPackageById } from "@/data/packages";
import { FolosesteCredit } from "./FolosesteCredit";
import { buildFaq } from "@/lib/faq-oferta";
import { INTREBARI_PARTENER } from "./materiale";
import { GenereazaArticol } from "./GenereazaArticol";
import { CerePlata } from "./CerePlata";
import { UNGHIURI_PARTENER } from "@/lib/ai";
import { articolePartener } from "@/lib/afiliati";
import { PRAG_PLATA_LEI, numeMagazin } from "@/lib/afiliati-magazine";
import { KitPartener } from "./KitPartener";
import { SITE } from "@/data/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contul de partener — MediaExpres", robots: { index: false } };

/** Contul partenerului: linkul, clickurile, comenzile aduse si comisionul. */
export default async function ContPartener({ params }: { params: { token: string } }) {
  const a = await afiliatDupaToken(params.token).catch(() => null);
  if (!a) notFound();
  const comenzi = await comenziAfiliat(a.cod, comisionPrimulClient(a)).catch(() => []);
  const platite = comenzi.filter((c) => c.platita).length;
  const link = `${SITE.url}/p/${a.cod}`;
  const lunaAsta = new Date().toLocaleDateString("ro-RO", { month: "long", timeZone: "Europe/Bucharest" });
  const castigLuna = comenzi
    .filter((c) => {
      const d = new Date(c.data);
      const acum = new Date();
      return c.platita && d.getMonth() === acum.getMonth() && d.getFullYear() === acum.getFullYear();
    })
    .reduce((s, c) => s + c.comision, 0);

  const ePersoana = a.tip === "persoana";
  // 20.12.2026 — și firmele pot folosi câștigul la o comandă, deci „ce s-a dat" se citește pentru toți.
  const vouchere = await voucherePartener(a.id).catch(() => []);
  const pretComanda = findPackageById("promo-50")?.price ?? 500;
  const castigTotal = comenzi.reduce((s, c) => s + c.comision, 0);
  const primit = vouchere.reduce((s, v) => s + v.suma, 0);
  const magazin = numeMagazin(a.magazin);
  // Răspunsurile de dat clienților sunt chiar cele de pe pagina ofertei (lib/faq-oferta.ts).
  // Articolele unice se arată doar când generarea e pornită (PARTENER_ARTICOL_AI=1).
  const articolePornite = process.env.PARTENER_ARTICOL_AI === "1";
  const articole = articolePornite ? await articolePartener(a.id).catch(() => []) : [];
  const toate = buildFaq(null);
  const faq = INTREBARI_PARTENER.map((q) => toate.find((f) => f.q === q)).filter((f): f is { q: string; a: string } => Boolean(f));
  const dePrimit = Math.max(0, castigTotal - primit);

  const carduri = [
    { e: "Clickuri pe link", v: String(a.clickuri) },
    { e: "Comenzi aduse", v: String(comenzi.length) },
    { e: "Comenzi plătite", v: String(platite) },
    ePersoana
      ? { e: `Vouchere ${magazin} de primit`, v: `${dePrimit} lei` }
      : { e: `Comision în ${lunaAsta}`, v: `${castigLuna} lei` },
  ];

  return (
    <section className="bg-slate-50">
      <div className="container max-w-4xl py-12">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-red">Cont de partener</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-brand-navy">{a.nume}</h1>
        <p className="text-sm text-slate-600">{a.firma}</p>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-brand-navy">Linkul dumneavoastră</p>
          <p className="mt-2 break-all rounded-lg bg-slate-100 px-3 py-3 font-mono text-sm font-semibold text-brand-navy">
            {link}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Duce la oferta completă: un articol în 50 de ziare, {pretComanda} lei. Clientul care intră prin link rămâne
            al dumneavoastră 90 de zile, chiar dacă revine pe site mai târziu.
          </p>
          <p className="mt-4 text-sm font-semibold text-brand-navy">Link pentru un singur ziar sau câteva</p>
          <p className="mt-2 break-all rounded-lg bg-slate-100 px-3 py-3 font-mono text-sm font-semibold text-brand-navy">
            {link}?la=ziare
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Pentru clientul care vrea doar ziarul din orașul lui sau câteva ziare, de la 200 lei: duce direct la pagina
            unde își bifează ziarele. La comenzile sub {COMANDA_INTREAGA_LEI} lei comisionul este{" "}
            {COMISION_PROCENT_MIC}% din comandă.
          </p>
          <p className="mt-3 text-sm text-slate-700">
            Codul dumneavoastră de recomandare: <strong className="font-mono text-brand-navy">{a.cod}</strong>. Dacă un
            client comandă fără link (a sunat, a scris pe WhatsApp), îi dați codul și îl scrie în formularul de
            comandă, la „Cod de recomandare”: comanda vă este atribuită la fel.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          {carduri.map((c) => (
            <div key={c.e} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{c.e}</p>
              <p className="mt-1 text-2xl font-bold text-brand-navy">{c.v}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <p className="font-semibold text-brand-navy">Comenzi aduse</p>
          {comenzi.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              Încă nicio comandă. Prima apare aici imediat ce este plasată, iar primul client plătit îți aduce{" "}
              <strong>{comisionPrimulClient(a)} lei</strong>.
            </p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="py-2">Data</th>
                  <th>Pachet</th>
                  <th>Stare</th>
                  <th className="text-right">Comision</th>
                </tr>
              </thead>
              <tbody>
                {comenzi.map((c, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="py-2">
                      {new Date(c.data).toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" })}
                    </td>
                    <td>{c.pachet}</td>
                    <td>{c.platita ? "✅ plătită" : "⏳ așteaptă plata"}</td>
                    <td className="text-right font-semibold">{c.platita ? `${c.comision} lei` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <KitPartener link={link} site={SITE.url} faq={faq} prezentare={`/recomanda/cont/${params.token}/prezentare`} />

        {articolePornite && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <p className="font-semibold text-brand-navy">Articol unic pentru blogul sau LinkedIn-ul dumneavoastră</p>
            <p className="mt-1">
              Fiecare articol e scris doar pentru dumneavoastră, deci nu apare la fel la alt partener. Linkul
              dumneavoastră e pus la final. Puteți genera 3 pe zi.
            </p>
            <GenereazaArticol
              token={params.token}
              unghiuri={UNGHIURI_PARTENER.map((u) => ({ id: u.id, nume: u.nume }))}
              initiale={articole.map((x) => ({ id: x.id, titlu: x.titlu, text: x.text }))}
            />
          </div>
        )}

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
          <p className="font-semibold text-brand-navy">Cartonașe de tipărit, cu cod QR</p>
          <p className="mt-1">
            Un afiș mic și 8 cartonașe pe o foaie A4, cu codul QR al linkului dumneavoastră. Le lăsați clienților sau le
            puneți la vedere; cine scanează și comandă vă este atribuit.
          </p>
          <a href={`/recomanda/cont/${params.token}/cartonas`} className="mt-3 inline-block rounded-lg bg-brand-navy px-4 py-2 font-semibold text-white">
            Deschide cartonașele
          </a>
        </div>

        {ePersoana ? (
          <div className="mt-6 rounded-xl bg-white p-5 text-sm text-slate-700">
            <p className="font-semibold text-brand-navy">Voucherele dumneavoastră {magazin}</p>
            <p className="mt-1">
              Câștigat în total: <strong>{castigTotal} lei</strong> · primit sau folosit: <strong>{primit} lei</strong> · rămas:{" "}
              <strong>{dePrimit} lei</strong>. Voucherul{" "}
              {magazin} vi-l trimitem pe email după ce ați adunat cel puțin {PRAG_PLATA_LEI} de lei
              {dePrimit >= PRAG_PLATA_LEI
                ? ": ați atins suma, îl puteți cere mai jos."
                : dePrimit > 0
                  ? ` (mai aveți ${PRAG_PLATA_LEI - dePrimit} de lei până acolo).`
                  : "."}
            </p>
            {vouchere.length > 0 && (
              <ul className="mt-3 space-y-1">
                {vouchere.map((v) => (
                  <li key={v.id}>
                    {new Date(v.trimis_la).toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" })} —{" "}
                    {v.cod === COD_CREDIT_COMANDA ? "folosit la o comandă: " : `voucher ${magazin} de `}
                    <strong>{v.suma} lei</strong>
                    {v.cod === COD_CREDIT_COMANDA ? "" : ", trimis pe email"}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="mt-6 rounded-xl bg-white p-5 text-sm text-slate-700">
          <p className="font-semibold text-brand-navy">Plata comisionului</p>
          <p className="mt-1">
            După ce ați adunat cel puțin {PRAG_PLATA_LEI} de lei din comenzi plătite, cereți plata din cont și ne
            trimiteți factura pe{" "}
            <a className="font-semibold underline" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
            . Plătim prin transfer bancar în contul {a.iban}.
          </p>
          {primit > 0 && (
            <p className="mt-2">
              Folosit până acum la comenzi: <strong>{primit} lei</strong> · rămas de facturat: <strong>{dePrimit} lei</strong>.
            </p>
          )}
        </div>
        )}

        {(dePrimit >= PRAG_PLATA_LEI || a.cerere_plata_la) && (
          <div className="mt-6 rounded-xl border border-emerald-300 bg-white p-5 text-sm text-slate-700">
            <p className="font-semibold text-brand-navy">Cereți plata</p>
            {a.cerere_plata_la ? (
              <p className="mt-1">
                Cererea de plată de <strong>{a.cerere_plata_suma} lei</strong>, trimisă pe{" "}
                {new Date(a.cerere_plata_la).toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" })}, e în lucru.{" "}
                {ePersoana ? `Voucherul ${magazin} vine pe email.` : "Dacă nu ați trimis încă factura, o puteți trimite pe email."}
              </p>
            ) : (
              <>
                <p className="mt-1">
                  Ați adunat <strong>{dePrimit} lei</strong>.{" "}
                  {ePersoana
                    ? `Îi puteți cere acum ca voucher ${magazin}`
                    : "Îi puteți cere acum prin transfer bancar, pe factura dumneavoastră"}
                  , sau îi lăsați în cont și îi folosiți la comenzi.
                </p>
                <CerePlata token={params.token} suma={dePrimit} eticheta={ePersoana ? `Cer voucherul ${magazin} (${dePrimit} lei)` : `Cer plata pe factură (${dePrimit} lei)`} />
              </>
            )}
          </div>
        )}

        {dePrimit > 0 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <p className="font-semibold text-brand-navy">Folosiți câștigul la o comandă</p>
            <p className="mt-1">
              Nu vreți să așteptați {ePersoana ? "voucherul" : "plata"}? Puteți folosi oricând suma adunată ({dePrimit}{" "}
              lei) ca reducere la o comandă de publicare în 50 de ziare ({pretComanda} lei). Plătiți doar diferența.
            </p>
            <FolosesteCredit token={params.token} disponibil={dePrimit} pret={pretComanda} />
          </div>
        )}
      </div>
    </section>
  );
}
