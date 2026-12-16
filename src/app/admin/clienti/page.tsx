import { redirect } from "next/navigation";
import { facturiStartco, cheieCui, cheieNume, surseDupaFirma, sursaFacturii } from "@/lib/facturi-startco";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { users, orders, subscriptions, orderSubmissions } from "@/db/schema";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { findPackageById } from "@/data/packages";
import { etichetaSursa } from "@/lib/sursa";
import { RecoverLeadsButton } from "./RecoverLeadsButton";
import { ImportLeadsButton } from "./ImportLeadsButton";
import { SendListButton } from "./SendListButton";
import { SendListToAnyone } from "./SendListToAnyone";
import { comenziRetea, eVanzare } from "@/lib/comenzi-retea";
import { cheltuieliPeLuni } from "@/lib/cheltuieli-reclame";

export const dynamic = "force-dynamic";

function formatDate(d: Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("ro-RO");
}

export default async function AdminClientiPage() {
  const session = getSession();
  if (!session) redirect("/admin/login?from=/admin/clienti");

  // Comenzile prin transfer bancar NU trec prin tabela `orders` (aia e a
  // platilor Stripe), ci prin `orderSubmissions`, legate pe EMAIL — comanda
  // exista inainte ca omul sa-si activeze contul. Fara ele, un client care a
  // platit 500 lei prin OP aparea in lista cu 0,00 RON si 0 plati, adica exact
  // pe dos fata de realitate.
  //
  // 08.09.2026 — filtrul pe `paymentMethod` lipsea, si un client cu o singura
  // comanda platita cu cardul aparea cu 2 plati si suma dubla. Motivul:
  // `orderSubmissions` tine materialele TUTUROR comenzilor, nu doar ale celor
  // prin OP. La card exista si rand in `orders` (scris de webhook), si rand
  // aici (articolul trimis dupa plata) — iar cand publicam, randul de aici
  // trece pe „published" si intra a doua oara la socoteala. Numaram de aici
  // strict comenzile prin OP, singurele care lipsesc din `orders`.
  const opPlati = await db
    .select({
      email: orderSubmissions.email,
      packageId: orderSubmissions.packageId,
    })
    .from(orderSubmissions)
    .where(
      and(
        eq(orderSubmissions.paymentMethod, "op"),
        or(
          eq(orderSubmissions.status, "paid"),
          eq(orderSubmissions.status, "published"),
        ),
      ),
    );

  const opDupaEmail = new Map<string, { count: number; total: number }>();
  for (const p of opPlati) {
    const key = p.email.toLowerCase();
    const pkg = findPackageById(p.packageId);
    const cur = opDupaEmail.get(key) || { count: 0, total: 0 };
    // `orders.amount` e in bani (cenți), deci si suma din pachete se aduce
    // la aceeasi unitate inainte de adunare.
    opDupaEmail.set(key, {
      count: cur.count + 1,
      total: cur.total + (pkg?.price ?? 0) * 100,
    });
  }

  /**
   * 22.09.2026 — sursa, langa fiecare client.
   *
   * O aveam pe comanda din 13.09, dar in lista de clienti nu scria nimic:
   * vedeai cine a platit si cat, niciodata de unde a venit. Asa nu poti
   * raspunde la „clientii mari de unde apar?" — si tocmai aia e intrebarea
   * care decide unde pui banii de reclama.
   *
   * Luam PRIMA sursa cunoscuta, nu ultima: pe noi ne intereseaza ce l-a adus
   * prima data, nu pe unde a intrat a treia oara. Se cauta in amandoua
   * drumurile — card si transfer — pentru ca un client poate avea doar unul
   * dintre ele.
   */
  const [surseCard, surseOp] = await Promise.all([
    db
      .select({ email: orders.email, source: orders.source, createdAt: orders.createdAt })
      .from(orders)
      .where(sql`${orders.source} IS NOT NULL`),
    db
      .select({
        email: orderSubmissions.email,
        source: orderSubmissions.source,
        createdAt: orderSubmissions.createdAt,
      })
      .from(orderSubmissions)
      .where(sql`${orderSubmissions.source} IS NOT NULL`),
  ]);

  const sursaDupaEmail = new Map<string, { source: string; cand: number }>();
  for (const r of [...surseCard, ...surseOp]) {
    if (!r.source || !r.email) continue;
    const key = r.email.toLowerCase();
    const cand = r.createdAt ? new Date(r.createdAt).getTime() : Number.MAX_SAFE_INTEGER;
    const cur = sursaDupaEmail.get(key);
    if (!cur || cand < cur.cand) sursaDupaEmail.set(key, { source: r.source, cand });
  }

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      phone: users.phone,
      companyName: users.companyName,
      companyCui: users.companyCui,
      createdAt: users.createdAt,
      paidCount: sql<number>`COALESCE(SUM(CASE WHEN ${orders.status} = 'paid' THEN 1 ELSE 0 END), 0)`.as("paid_count"),
      totalSpent: sql<number>`COALESCE(SUM(CASE WHEN ${orders.status} = 'paid' THEN ${orders.amount} ELSE 0 END), 0)`.as("total_spent"),
    })
    .from(users)
    .leftJoin(orders, eq(orders.userId, users.id))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt));

  const activeSubs = await db
    .select({
      userId: subscriptions.userId,
      planId: subscriptions.planId,
      category: subscriptions.category,
      articlesRemaining: subscriptions.articlesRemaining,
    })
    .from(subscriptions)
    .where(eq(subscriptions.status, "active"));

  const subByUser = new Map(activeSubs.map((s) => [s.userId, s]));

  // Cardul + OP, intr-o singura cifra pe client.
  const clienti = rows.map((u) => {
    const op = opDupaEmail.get(u.email.toLowerCase());
    return {
      ...u,
      sursa: sursaDupaEmail.get(u.email.toLowerCase())?.source ?? null,
      paidCount: (Number(u.paidCount) || 0) + (op?.count ?? 0),
      totalSpent: (Number(u.totalSpent) || 0) + (op?.total ?? 0),
    };
  });

  // 16.11.2026 — toți clienții din facturile StartCo (și cei veniți pe WhatsApp, fără cont pe site).
  const [facturi, surseF] = await Promise.all([facturiStartco(), surseDupaFirma()]);
  const peClient = new Map<string, { nume: string; cui: string; n: number; lei: number; ultima: string; sursa: string | null; neincasate: number }>();
  for (const f of facturi) {
    if ((Number(f.total) || 0) <= 0) continue;
    const k = cheieCui(f.client?.identifier) || cheieNume(f.client?.name);
    const c = peClient.get(k) || { nume: f.client?.name || "—", cui: f.client?.identifier || "", n: 0, lei: 0, ultima: "", sursa: null, neincasate: 0 };
    c.n += 1;
    c.lei += Number(f.total) || 0;
    if (f.dateEmitted > c.ultima) c.ultima = f.dateEmitted;
    if (f.status === "Emisa") c.neincasate += 1;
    c.sursa = c.sursa || sursaFacturii(f, surseF);
    peClient.set(k, c);
  }
  const clientiFacturi = [...peClient.values()].sort((a, b) => (a.ultima < b.ultima ? 1 : -1));
  const leiF = (v: number) => v.toLocaleString("ro-RO", { style: "currency", currency: "RON" });

  // 12.12.2026 — toate comenzile din Rețeaua Expres: vânzări pe luni + clienți.
  const vanzari = (await comenziRetea()).filter(eVanzare);
  const peLuna = new Map<string, { n: number; lei: number; incasat: number }>();
  const clientiRetea = new Map<string, { nume: string; email: string | null; telefon: string | null; n: number; lei: number; ultima: string }>();
  for (const c of vanzari) {
    const luna = c.creata_la.slice(0, 7);
    const l = peLuna.get(luna) || { n: 0, lei: 0, incasat: 0 };
    l.n += 1;
    l.lei += c.pret;
    if (c.platit) l.incasat += c.pret;
    peLuna.set(luna, l);
    const k = c.email || c.client.trim().toLowerCase();
    const cl = clientiRetea.get(k) || { nume: c.client, email: c.email, telefon: c.telefon, n: 0, lei: 0, ultima: "" };
    cl.n += 1;
    cl.lei += c.pret;
    if (c.creata_la > cl.ultima) cl.ultima = c.creata_la;
    if (!cl.telefon && c.telefon) cl.telefon = c.telefon;
    clientiRetea.set(k, cl);
  }
  // 12.12.2026 — lunile dinaintea Retelei (august) vin din comenzile MediaExpres:
  // plati cu cardul + comenzi OP platite. O comanda = un e-mail intr-o zi.
  const primaLunaRetea = [...peLuna.keys()].sort()[0] || "9999-99";
  {
    const card = await db
      .select({ email: orders.email, lei: orders.amount, la: orders.createdAt })
      .from(orders)
      .where(eq(orders.status, "paid"));
    const op = await db
      .select({ email: orderSubmissions.email, pachet: orderSubmissions.packageId, la: orderSubmissions.createdAt, firma: orderSubmissions.companyName })
      .from(orderSubmissions)
      .where(and(eq(orderSubmissions.paymentMethod, "op"), or(eq(orderSubmissions.status, "paid"), eq(orderSubmissions.status, "published"))));
    const vazut = new Set<string>();
    const adauga = (email: string, lei: number, la: Date, firma?: string | null) => {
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
      l.incasat += lei; // card platit / OP confirmat
      peLuna.set(luna, l);
      const cl = clientiRetea.get(e) || { nume: firma || e, email: e, telefon: null, n: 0, lei: 0, ultima: "" };
      cl.n += 1;
      cl.lei += lei;
      const iso = new Date(la).toISOString();
      if (iso > cl.ultima) cl.ultima = iso;
      clientiRetea.set(e, cl);
    };
    for (const c of card) adauga(c.email, Math.round((c.lei || 50000) / 100), c.la);
    for (const o of op) adauga(o.email, findPackageById(o.pachet)?.price ?? 500, o.la, o.firma);
  }

  // Sumele adevarate vin din facturile StartCo (in Retea multe comenzi n-au pretul trecut).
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
  // 16.12.2026 — cheltuiala pe reclame pe luna: Facebook (campaniile MediaExpres) + Google = ce aduce comenzi;
  // reclamele pentru ziare / clienti / altele sunt afisate separat, nu scad din vanzari.
  const reclameLuna = new Map<string, { vanzare: number; altele: number }>();
  for (const r of await cheltuieliPeLuni().catch(() => [])) {
    const x = reclameLuna.get(r.luna) || { vanzare: 0, altele: 0 };
    if (r.platforma === "facebook" || r.platforma === "google") x.vanzare += Number(r.lei) || 0;
    else x.altele += Number(r.lei) || 0;
    reclameLuna.set(r.luna, x);
  }
  const luni = [...peLuna.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const listaRetea = [...clientiRetea.values()].sort((a, b) => (a.ultima < b.ultima ? 1 : -1));
  const numeLuna = (l: string) => new Date(l + "-01T12:00:00").toLocaleDateString("ro-RO", { month: "long", year: "numeric" });

  return (
    <div>
      <h1 className="font-serif text-3xl font-bold text-brand-navy">Clienti</h1>
      <p className="mt-2 text-sm text-slate-600">
        Toți utilizatorii care au un cont sau au făcut o plată.
      </p>

      <div className="mt-6 flex flex-wrap items-start gap-3">
        <ImportLeadsButton />
      </div>

      <div className="mt-3">
        <RecoverLeadsButton />
      </div>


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

      {listaRetea.length > 0 && (
        <details className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <summary className="cursor-pointer bg-slate-50 p-4 text-sm font-semibold text-brand-navy">
            Toți clienții din Rețeaua Expres: {listaRetea.length} firme
          </summary>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2">Firma</th>
                  <th className="px-4 py-2">Contact</th>
                  <th className="px-4 py-2">Comenzi</th>
                  <th className="px-4 py-2">Total</th>
                  <th className="px-4 py-2">Ultima</th>
                </tr>
              </thead>
              <tbody>
                {listaRetea.map((c) => (
                  <tr key={(c.email || "") + c.nume} className="border-t border-slate-100">
                    <td className="px-4 py-2 font-medium text-brand-navy">{c.nume}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">
                      {c.email && <p>{c.email}</p>}
                      {c.telefon && <p>{c.telefon}</p>}
                    </td>
                    <td className="px-4 py-2 text-slate-600">{c.n}</td>
                    <td className="px-4 py-2">{leiF(c.lei)}</td>
                    <td className="px-4 py-2 text-slate-500">{c.ultima ? new Date(c.ultima).toLocaleDateString("ro-RO") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {clientiFacturi.length > 0 && (
        <details className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white" open>
          <summary className="cursor-pointer bg-slate-50 p-4 text-sm font-semibold text-brand-navy">
            Clienți din facturi (StartCo): {clientiFacturi.length} firme, {leiF(clientiFacturi.reduce((s2, c) => s2 + c.lei, 0))} facturat
          </summary>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2">Firma</th>
                <th className="px-4 py-2">Facturi</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Ultima</th>
                <th className="px-4 py-2">Sursă</th>
              </tr>
            </thead>
            <tbody>
              {clientiFacturi.map((c) => (
                <tr key={c.nume + c.cui} className="border-t border-slate-100">
                  <td className="px-4 py-2">
                    <p className="font-medium text-brand-navy">{c.nume}</p>
                    {c.cui && <p className="text-xs text-slate-400">{c.cui}</p>}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {c.n}
                    {c.neincasate > 0 && <span className="ml-1 text-xs text-amber-700">({c.neincasate} nebifate încasate)</span>}
                  </td>
                  <td className="px-4 py-2 font-semibold">{leiF(c.lei)}</td>
                  <td className="px-4 py-2 text-xs text-slate-600">{c.ultima}</td>
                  <td className="px-4 py-2 text-xs text-slate-600">{c.sursa ? etichetaSursa(c.sursa) : "WhatsApp / direct (din reclama Facebook)"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <div className="my-6">
        <SendListToAnyone />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Firma</th>
              <th className="px-4 py-3">Venit din</th>
              <th className="px-4 py-3">Plăți</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Abonament</th>
              <th className="px-4 py-3">Intrat</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {clienti.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  Niciun client.
                </td>
              </tr>
            ) : (
              clienti.map((u) => {
                const sub = subByUser.get(u.id);
                return (
                  <tr key={u.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{u.name || "—"}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.companyName || <span className="text-slate-400">—</span>}
                      {u.companyCui && <p className="text-xs text-slate-400">{u.companyCui}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.sursa ? (
                        etichetaSursa(u.sursa)
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.paidCount}</td>
                    <td className="px-4 py-3 font-semibold">
                      {((Number(u.totalSpent) || 0) / 100).toLocaleString("ro-RO", { style: "currency", currency: "RON" })}
                    </td>
                    <td className="px-4 py-3">
                      {sub ? (
                        <span className="inline-flex rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                          {sub.planId} • {sub.articlesRemaining} rest
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <SendListButton email={u.email} name={u.name} />
                      <Link href={`/admin/clienti/${u.id}`} className="ml-3 text-xs font-medium text-brand-red hover:underline">
                        Deschide →
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
