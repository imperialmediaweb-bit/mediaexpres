import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { situatieParteneri } from "@/lib/afiliati";
import { SITE } from "@/data/site";
import { TrimiteVoucher } from "./TrimiteVoucher";
import { StergePartener } from "./StergePartener";
import { PRAG_PLATA_LEI, numeMagazin } from "@/lib/afiliati-magazine";

export const dynamic = "force-dynamic";

/**
 * 13.11.2026 — programul de recomandari: toti partenerii, ce au adus si ce
 * li se datoreaza. Persoanele fizice primesc vouchere eMAG (cumparate de
 * proprietar pe eMAG, cu factura); codul se pune aici si pleaca pe email.
 */
export default async function AdminRecomandari() {
  if (!getSession()) redirect("/admin/login?from=/admin/recomandari");
  const lista = await situatieParteneri().catch(() => []);
  // 20.12.2026 — voucherul pleacă abia de la PRAG_PLATA_LEI adunați; sub prag doar se vede cât s-a strâns.
  const deTrimis = lista.filter((p) => p.afiliat.tip === "persoana" && p.deTrimis >= PRAG_PLATA_LEI);
  // Firmele care au cerut plata (trimit factura pe email) — de urmărit până se plătește.
  const cereriFirme = lista.filter((p) => p.afiliat.tip !== "persoana" && p.afiliat.cerere_plata_la);
  const subPrag = lista.filter((p) => p.afiliat.tip === "persoana" && p.deTrimis > 0 && p.deTrimis < PRAG_PLATA_LEI);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <h1 className="text-2xl font-bold text-slate-900">Parteneri (recomandări)</h1>
      <p className="mt-1 text-sm text-slate-600">
        {lista.length} parteneri · {lista.reduce((s, p) => s + p.clienti, 0)} clienți plătiți aduși ·{" "}
        {deTrimis.reduce((s, p) => s + p.deTrimis, 0)} lei în vouchere de trimis
        {subPrag.length > 0 ? ` · ${subPrag.reduce((s, p) => s + p.deTrimis, 0)} lei adunați sub pragul de ${PRAG_PLATA_LEI} lei (${subPrag.length} parteneri)` : ""}
      </p>

      {cereriFirme.length > 0 && (
        <div className="mt-6 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm">
          <p className="font-semibold text-emerald-900">Firme care au cerut plata pe factură</p>
          {cereriFirme.map((p) => (
            <p key={p.afiliat.id} className="mt-2">
              <strong>{p.afiliat.nume}</strong> ({p.afiliat.firma}) · {p.afiliat.email} · {p.afiliat.cerere_plata_suma} lei · cerută pe{" "}
              {new Date(p.afiliat.cerere_plata_la as Date).toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" })} · IBAN {p.afiliat.iban}
            </p>
          ))}
        </div>
      )}

      {deTrimis.length > 0 && (
        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="font-semibold text-amber-900">Vouchere de trimis (au adunat cel puțin {PRAG_PLATA_LEI} lei)</p>
          <p className="text-sm text-amber-800">
            Cumpărați cardul cadou de la magazinul ales de partener (pe firmă, cu factură), puneți codul aici și apăsați „Trimite”. Partenerul îl
            primește pe email.
          </p>
          <div className="mt-3 space-y-3">
            {deTrimis.map((p) => (
              <div key={p.afiliat.id} className="rounded-lg bg-white p-3">
                <p className="text-sm">
                  <strong>{p.afiliat.nume}</strong> · {p.afiliat.email} · magazin: <strong>{numeMagazin(p.afiliat.magazin)}</strong> · de primit: <strong>{p.deTrimis} lei</strong>{" "}
                  {p.afiliat.cerere_plata_la ? (
                    <span className="rounded bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">A CERUT PLATA</span>
                  ) : (
                    <span className="text-xs text-slate-500">(n-a cerut încă: poate o folosește la comenzi)</span>
                  )}
                </p>
                <TrimiteVoucher afiliatId={p.afiliat.id} suma={p.deTrimis} />
              </div>
            ))}
          </div>
        </div>
      )}

      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-slate-500">
          <tr>
            <th className="py-2">Partener</th>
            <th>Tip</th>
            <th>Link</th>
            <th className="text-right">Clickuri</th>
            <th className="text-right">Clienți plătiți</th>
            <th className="text-right">Câștigat</th>
            <th className="text-right">Dat</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((p) => (
            <tr key={p.afiliat.id} className="border-t border-slate-200">
              <td className="py-2">
                <strong>{p.afiliat.nume}</strong>
                <br />
                <span className="text-slate-500">{p.afiliat.email} · {p.afiliat.telefon}</span>
                {p.clienti === 0 && p.castigat === 0 && p.trimis === 0 && (
                  <>
                    {" · "}
                    <StergePartener afiliatId={p.afiliat.id} nume={p.afiliat.nume} />
                  </>
                )}
              </td>
              <td>{p.afiliat.tip === "persoana" ? `Persoană fizică — vouchere ${numeMagazin(p.afiliat.magazin)}` : `Firmă / PFA — ${p.afiliat.firma}`}</td>
              <td className="font-mono text-xs">{SITE.url.replace(/^https?:\/\//, "")}/p/{p.afiliat.cod}</td>
              <td className="text-right">{p.afiliat.clickuri}</td>
              <td className="text-right">{p.clienti}</td>
              <td className="text-right">{p.castigat} lei</td>
              <td className="text-right">{p.afiliat.tip === "persoana" ? `${p.trimis} lei` : p.trimis > 0 ? `pe factură · ${p.trimis} lei folosiți la comenzi` : "pe factură"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {lista.length === 0 && <p className="mt-4 text-sm text-slate-500">Niciun partener înscris încă.</p>}
    </div>
  );
}
