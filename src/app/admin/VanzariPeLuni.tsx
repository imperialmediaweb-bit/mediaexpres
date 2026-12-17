import { db } from "@/db";
import { orders, orderSubmissions } from "@/db/schema";
import { and, eq, or } from "drizzle-orm";
import { findPackageById } from "@/data/packages";
import { facturiStartco } from "@/lib/facturi-startco";
import { comenziRetea, eVanzare } from "@/lib/comenzi-retea";
import { cheltuieliPeLuni } from "@/lib/cheltuieli-reclame";

/**
 * 17.12.2026 — vanzarile pe luni din comenzile Retelei (+ lunile dinainte din
 * comenzile MediaExpres), facturile StartCo si reclamele. Aceeasi socoteala ca
 * pe pagina Clienti, pusa si pe Dashboard (user: „sa pui aici… pe luni cu grafice").
 */
export async function vanzariPeLuni() {
  const vanzari = (await comenziRetea()).filter(eVanzare);
  const peLuna = new Map<string, { n: number; lei: number; incasat: number }>();
  for (const c of vanzari) {
    const luna = c.creata_la.slice(0, 7);
    const l = peLuna.get(luna) || { n: 0, lei: 0, incasat: 0 };
    l.n += 1;
    l.lei += c.pret;
    if (c.platit) l.incasat += c.pret;
    peLuna.set(luna, l);
  }
  const primaLunaRetea = [...peLuna.keys()].sort()[0] || "9999-99";
  const card = await db
    .select({ email: orders.email, lei: orders.amount, la: orders.createdAt })
    .from(orders)
    .where(eq(orders.status, "paid"));
  const op = await db
    .select({ email: orderSubmissions.email, pachet: orderSubmissions.packageId, la: orderSubmissions.createdAt })
    .from(orderSubmissions)
    .where(and(eq(orderSubmissions.paymentMethod, "op"), or(eq(orderSubmissions.status, "paid"), eq(orderSubmissions.status, "published"))));
  const vazut = new Set<string>();
  const adauga = (email: string, lei: number, la: Date) => {
    const luna = new Date(la).toISOString().slice(0, 7);
    if (luna >= primaLunaRetea) return;
    const e = email.trim().toLowerCase();
    if (/legio|medialux|mediaexpres|test/i.test(e)) return;
    const k = e + "|" + new Date(la).toISOString().slice(0, 10);
    if (vazut.has(k)) return;
    vazut.add(k);
    const l = peLuna.get(luna) || { n: 0, lei: 0, incasat: 0 };
    l.n += 1;
    l.lei += lei;
    l.incasat += lei;
    peLuna.set(luna, l);
  };
  for (const c of card) adauga(c.email, Math.round((c.lei || 50000) / 100), c.la);
  for (const o of op) adauga(o.email, findPackageById(o.pachet)?.price ?? 500, o.la);

  const facturi = await facturiStartco().catch(() => []);
  const factLuna = new Map<string, { lei: number; incasat: number }>();
  for (const f of facturi) {
    const t = Number(f.total) || 0;
    if (t <= 0 || f.status === "Anulata") continue;
    const l = String(f.dateEmitted || "").slice(0, 7);
    const x = factLuna.get(l) || { lei: 0, incasat: 0 };
    x.lei += t;
    if (f.status === "Incasata") x.incasat += t;
    factLuna.set(l, x);
    if (!peLuna.has(l)) peLuna.set(l, { n: 0, lei: 0, incasat: 0 });
  }
  const reclameLuna = new Map<string, { vanzare: number; altele: number }>();
  for (const r of await cheltuieliPeLuni().catch(() => [])) {
    const x = reclameLuna.get(r.luna) || { vanzare: 0, altele: 0 };
    if (r.platforma === "facebook" || r.platforma === "google") x.vanzare += Number(r.lei) || 0;
    else x.altele += Number(r.lei) || 0;
    reclameLuna.set(r.luna, x);
  }
  const luni = [...peLuna.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return { vanzari, luni, factLuna, reclameLuna };
}

export async function VanzariPeLuni() {
  const { vanzari, luni, factLuna, reclameLuna } = await vanzariPeLuni();
  const leiF = (v: number) => v.toLocaleString("ro-RO", { style: "currency", currency: "RON" });
  const numeLuna = (l: string) => new Date(l + "-01T12:00:00").toLocaleDateString("ro-RO", { month: "long", year: "numeric" });
  return (
    <>
      {luni.length > 0 && (
        <details className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white" open>
          <summary className="cursor-pointer bg-slate-50 p-4 text-sm font-semibold text-brand-navy">
            Vânzări pe luni: {vanzari.length} comenzi, {leiF([...factLuna.values()].reduce((s2, x) => s2 + x.lei, 0))} facturat
          </summary>
          <p className="px-4 pt-2 text-xs text-slate-500">
            Comenzi = cele plătite sau cu articole apărute în Rețea (lunile dinainte, din comenzile MediaExpres). Fără preț trecut = 500 lei.
          </p>
          {(() => {
            const cron = [...luni].reverse();
            const rec = (l: string) => reclameLuna.get(l)?.vanzare ?? 0;
            const max = Math.max(1, ...cron.map(([l, v]) => Math.max(v.lei, rec(l))));
            const total = cron.reduce((a, [, v]) => a + v.lei, 0);
            const totalN = cron.reduce((a, [, v]) => a + v.n, 0);
            const totalInc = cron.reduce((a, [, v]) => a + v.incasat, 0);
            const totalRec = cron.reduce((a, [l]) => a + rec(l), 0);
            const totalAlte = cron.reduce((a, [l]) => a + (reclameLuna.get(l)?.altele ?? 0), 0);
            const totalFact = cron.reduce((a, [l]) => a + (factLuna.get(l)?.lei ?? 0), 0);
            return (
              <>
                <div className="px-4 py-4">
                  <div className="mb-4 grid gap-3 text-sm sm:grid-cols-4">
                    <p className="rounded-lg bg-slate-50 p-3">Vânzări<br /><b className="text-lg text-brand-navy">{leiF(total)}</b><br /><span className="text-xs text-slate-500">{totalN} comenzi</span></p>
                    <p className="rounded-lg bg-green-50 p-3">Încasat<br /><b className="text-lg text-green-700">{leiF(totalInc)}</b></p>
                    <p className="rounded-lg bg-rose-50 p-3">Reclame (Facebook + Google)<br /><b className="text-lg text-rose-700">{leiF(totalRec)}</b><br /><span className="text-xs text-slate-500">{totalN ? leiF(totalRec / totalN) : "—"} pe comandă</span></p>
                    <p className="rounded-lg bg-slate-50 p-3">Rămâne (vânzări − reclame)<br /><b className="text-lg text-brand-navy">{leiF(total - totalRec)}</b></p>
                  </div>
                  <div className="flex h-52 items-end gap-3">
                    {cron.map(([l, v]) => (
                      <div key={l} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex w-full items-end justify-center gap-1">
                          <div className="flex w-1/2 flex-col items-center">
                            <span className="text-[10px] font-semibold text-brand-navy">{Math.round(v.lei).toLocaleString("ro-RO")}</span>
                            <div className="w-full rounded-t-md bg-brand-navy/80" style={{ height: `${Math.max(4, (v.lei / max) * 150)}px` }} title={`${v.n} comenzi`} />
                          </div>
                          <div className="flex w-1/2 flex-col items-center">
                            <span className="text-[10px] font-semibold text-rose-700">{Math.round(rec(l)).toLocaleString("ro-RO")}</span>
                            <div className="w-full rounded-t-md bg-rose-400/80" style={{ height: `${Math.max(rec(l) ? 4 : 0, (rec(l) / max) * 150)}px` }} title="reclame" />
                          </div>
                        </div>
                        <span className="text-xs capitalize text-slate-500">{numeLuna(l).split(" ")[0]}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-500"><span className="inline-block h-2 w-3 bg-brand-navy/80" /> vânzări &nbsp; <span className="inline-block h-2 w-3 bg-rose-400/80" /> reclame Facebook + Google. Reclamele pentru ziare, clienți și altele ({leiF(totalAlte)}) nu sunt scăzute aici.</p>
                </div>
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2">Luna</th>
                      <th className="px-4 py-2">Comenzi</th>
                      <th className="px-4 py-2">Vânzări</th>
                      <th className="px-4 py-2">Încasat</th>
                      <th className="px-4 py-2">Facturat</th>
                      <th className="px-4 py-2">Reclame</th>
                      <th className="px-4 py-2">Rămâne</th>
                      <th className="px-4 py-2">Cost / comandă</th>
                    </tr>
                  </thead>
                  <tbody>
                    {luni.map(([l, v]) => (
                      <tr key={l} className="border-t border-slate-100">
                        <td className="px-4 py-2 font-medium capitalize text-brand-navy">{numeLuna(l)}</td>
                        <td className="px-4 py-2 text-slate-600">{v.n}</td>
                        <td className="px-4 py-2 font-semibold">{leiF(v.lei)}</td>
                        <td className="px-4 py-2 text-green-700">{leiF(v.incasat)}</td>
                        <td className="px-4 py-2">{leiF(factLuna.get(l)?.lei ?? 0)}</td>
                        <td className="px-4 py-2 text-rose-700">{leiF(rec(l))}</td>
                        <td className="px-4 py-2 font-semibold">{leiF(v.lei - rec(l))}</td>
                        <td className="px-4 py-2 text-slate-600">{v.n ? leiF(rec(l) / v.n) : "—"}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                      <td className="px-4 py-2">Total</td>
                      <td className="px-4 py-2">{totalN}</td>
                      <td className="px-4 py-2">{leiF(total)}</td>
                      <td className="px-4 py-2 text-green-700">{leiF(totalInc)}</td>
                      <td className="px-4 py-2">{leiF(totalFact)}</td>
                      <td className="px-4 py-2 text-rose-700">{leiF(totalRec)}</td>
                      <td className="px-4 py-2">{leiF(total - totalRec)}</td>
                      <td className="px-4 py-2">{totalN ? leiF(totalRec / totalN) : "—"}</td>
                    </tr>
                  </tbody>
                </table>
                </div>
              </>
            );
          })()}
        </details>
      )}
    </>
  );
}
