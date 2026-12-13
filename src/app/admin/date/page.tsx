import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { etichetaSursa } from "@/lib/sursa";
import { comenziRetea, eVanzare } from "@/lib/comenzi-retea";
import { cheltuieliPeLuni, cheltuieliPeCampanii } from "@/lib/cheltuieli-reclame";
import { searchConsole, ga4Surse, sitemapuri } from "@/lib/google-date";

export const dynamic = "force-dynamic";

/**
 * 13.12.2026 (owner: „vreau să am datele, să fac reclame pe baza lor"):
 * vânzări, cheltuieli pe reclame, cost pe comandă, de unde vin comenzile,
 * Google (Search Console) și vizitele din motoarele AI — într-o singură pagină.
 */
const lei = (v: number) => Math.round(v).toLocaleString("ro-RO") + " lei";
const numeLuna = (l: string) => new Date(l + "-01T12:00:00").toLocaleDateString("ro-RO", { month: "long", year: "numeric" });

function platformaDinSursa(et: string): string {
  const e = et.toLowerCase();
  if (e.includes("facebook") || e.includes("instagram")) return "facebook";
  if (e.includes("google ads")) return "google";
  if (e.includes("tiktok")) return "tiktok";
  return "";
}

export default async function DatePage() {
  if (!getSession()) redirect("/admin/login?from=/admin/date");

  const [retea, chLuni, chCamp, scCuvinte, scPagini, scZile, ga, sm] = await Promise.all([
    comenziRetea(),
    cheltuieliPeLuni().catch(() => []),
    cheltuieliPeCampanii(30).catch(() => []),
    searchConsole(["query"], 28, 40),
    searchConsole(["page"], 28, 20),
    searchConsole(["date"], 90, 100),
    ga4Surse(28),
    sitemapuri(),
  ]);

  // Vânzări pe luni (Rețea = toate comenzile)
  const vanzari = retea.filter(eVanzare);
  const luni = new Map<string, { n: number; lei: number; fb: number; google: number; alte: number }>();
  for (const c of vanzari) {
    const l = c.creata_la.slice(0, 7);
    const x = luni.get(l) || { n: 0, lei: 0, fb: 0, google: 0, alte: 0 };
    x.n++;
    x.lei += c.pret;
    luni.set(l, x);
  }
  for (const c of chLuni) {
    const x = luni.get(c.luna) || { n: 0, lei: 0, fb: 0, google: 0, alte: 0 };
    if (c.platforma === "facebook") x.fb += c.lei;
    else if (c.platforma === "google") x.google += c.lei;
    else x.alte += c.lei;
    luni.set(c.luna, x);
  }
  const listaLuni = [...luni.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const lunaAcum = new Date().toISOString().slice(0, 7);
  const acum = luni.get(lunaAcum) || { n: 0, lei: 0, fb: 0, google: 0, alte: 0 };
  const chAcum = acum.fb + acum.google;

  // De unde vin comenzile (site MediaExpres, ultimele 90 de zile; o comandă = e-mail + zi)
  const surseRows = (await db
    .execute(sql`
      SELECT lower(trim(email)) AS email, source, created_at::date AS zi FROM order_submission
       WHERE status IN ('paid','published') AND created_at > now() - interval '90 days'
      UNION
      SELECT lower(trim(email)), source, created_at::date FROM "order"
       WHERE status = 'paid' AND created_at > now() - interval '90 days'`)
    .catch(() => [])) as unknown as { email: string; source: string | null; zi: string }[];
  const vazut = new Map<string, string>();
  for (const r of surseRows) {
    if (/legio|medialux|mediaexpres|test/i.test(r.email || "")) continue;
    const k = `${r.email}|${String(r.zi).slice(0, 10)}`;
    const et = etichetaSursa(r.source);
    if (!vazut.has(k) || vazut.get(k) === "necunoscută") vazut.set(k, et);
  }
  const peSursa = new Map<string, number>();
  for (const et of vazut.values()) {
    const scurt = et.split(" — ")[0].split(" (")[0];
    peSursa.set(scurt, (peSursa.get(scurt) || 0) + 1);
  }
  const ch90 = await cheltuieliPeCampanii(90).catch(() => []);
  const chPePlatforma = new Map<string, number>();
  for (const c of ch90) chPePlatforma.set(c.platforma, (chPePlatforma.get(c.platforma) || 0) + c.lei);
  const surse = [...peSursa.entries()].sort((a, b) => b[1] - a[1]);

  // Google
  const scTotal = (scZile || []).reduce((a, r) => ({ c: a.c + r.clicks, i: a.i + r.impressions }), { c: 0, i: 0 });
  const aiSurse = (ga || []).filter((g) => /chatgpt|openai|perplexity|claude|copilot|gemini|bing/i.test(g.sursa));

  const Card = ({ t, v, s }: { t: string; v: string; s?: string }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-xs uppercase tracking-wider text-slate-500">{t}</p>
      <p className="mt-2 text-2xl font-bold text-brand-navy">{v}</p>
      {s && <p className="mt-1 text-xs text-slate-500">{s}</p>}
    </div>
  );

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-bold text-brand-navy">Date: vânzări, reclame, Google</h1>
        <p className="mt-2 text-sm text-slate-600">
          Vânzări din Rețea (comandă fără preț = 500 lei). Cheltuieli pe reclame scrise zilnic din conturile de reclame. Google din Search Console.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card t={`Vânzări ${numeLuna(lunaAcum)}`} v={lei(acum.lei)} s={`${acum.n} comenzi`} />
        <Card t="Reclame MediaExpres luna asta" v={lei(chAcum)} s={`Facebook ${lei(acum.fb)} · Google ${lei(acum.google)} · alte reclame ${lei(acum.alte)}`} />
        <Card t="Cost reclame pe comandă" v={acum.n ? lei(chAcum / acum.n) : "—"} s="toate comenzile lunii" />
        <Card t="Rămas după reclame" v={lei(acum.lei - chAcum)} s="fără servere, AI, taxe" />
      </section>

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <h2 className="p-4 font-semibold text-brand-navy">Pe luni</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2">Luna</th><th className="px-4 py-2">Comenzi</th><th className="px-4 py-2">Vânzări</th>
              <th className="px-4 py-2">Facebook</th><th className="px-4 py-2">Google</th><th className="px-4 py-2">Cost/comandă</th><th className="px-4 py-2">Rămas</th><th className="px-4 py-2">Alte reclame*</th>
            </tr>
          </thead>
          <tbody>
            {listaLuni.map(([l, x]) => {
              const ch = x.fb + x.google;
              return (
                <tr key={l} className="border-t border-slate-100">
                  <td className="px-4 py-2 font-medium capitalize">{numeLuna(l)}</td>
                  <td className="px-4 py-2">{x.n}</td>
                  <td className="px-4 py-2 font-semibold">{lei(x.lei)}</td>
                  <td className="px-4 py-2">{x.fb ? lei(x.fb) : "—"}</td>
                  <td className="px-4 py-2">{x.google ? lei(x.google) : "—"}</td>
                  <td className="px-4 py-2">{x.n && ch ? lei(ch / x.n) : "—"}</td>
                  <td className="px-4 py-2 text-green-700">{lei(x.lei - ch)}</td>
                  <td className="px-4 py-2 text-slate-500">{x.alte ? lei(x.alte) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="px-4 pb-3 text-xs text-slate-500">* Alte reclame din același cont: promovările incluse clienților, urmăritori pe ziare, alte firme (Sarami, Media Chief, parohie…). Nu intră la costul pe comandă.</p>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-brand-navy">De unde vin comenzile (site, 90 de zile)</h2>
          <p className="mt-1 text-xs text-slate-500">Comenzile din WhatsApp intră aici doar dacă le adaugi în admin cu sursa lor.</p>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Sursa</th><th>Comenzi</th><th>Reclame 90 zile</th><th>Cost/comandă</th></tr></thead>
            <tbody>
              {surse.map(([s, n]) => {
                const p = platformaDinSursa(s);
                const ch = p ? chPePlatforma.get(p) || 0 : 0;
                return (
                  <tr key={s} className="border-t border-slate-100">
                    <td className="py-1.5">{s}</td><td>{n}</td><td>{ch ? lei(ch) : "—"}</td><td>{ch ? lei(ch / n) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-brand-navy">Campanii, ultimele 30 de zile</h2>
          {chCamp.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Încă nu sunt cheltuieli scrise. Se completează zilnic, automat.</p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Campanie</th><th>Lei</th><th>Clicuri</th><th>Lei/clic</th></tr></thead>
              <tbody>
                {chCamp.slice(0, 25).map((c) => (
                  <tr key={c.platforma + c.campanie} className="border-t border-slate-100">
                    <td className="py-1.5"><span className="mr-1 rounded bg-slate-100 px-1.5 text-xs">{c.platforma}</span>{c.campanie}</td>
                    <td>{lei(c.lei)}</td><td>{c.clicuri}</td><td>{c.clicuri ? (c.lei / c.clicuri).toFixed(2) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-brand-navy">Google: ce caută oamenii (28 de zile)</h2>
          {scCuvinte === null ? (
            <p className="mt-3 text-sm text-red-600">Search Console nu răspunde (cheia sau accesul).</p>
          ) : (
            <>
              <p className="mt-1 text-xs text-slate-500">90 de zile: {scTotal.c} clicuri, {scTotal.i.toLocaleString("ro-RO")} afișări.</p>
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Căutare</th><th>Clicuri</th><th>Afișări</th><th>Poziție</th></tr></thead>
                <tbody>
                  {scCuvinte.map((r) => (
                    <tr key={r.keys[0]} className="border-t border-slate-100">
                      <td className="py-1">{r.keys[0]}</td><td>{r.clicks}</td><td>{r.impressions}</td>
                      <td className={r.position <= 10 ? "font-semibold text-green-700" : r.position <= 20 ? "text-amber-600" : "text-slate-500"}>{r.position.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold text-brand-navy">Pagini din Google (28 de zile)</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Pagina</th><th>Clicuri</th><th>Afișări</th><th>Poziție</th></tr></thead>
              <tbody>
                {(scPagini || []).map((r) => (
                  <tr key={r.keys[0]} className="border-t border-slate-100">
                    <td className="py-1 break-all">{r.keys[0].replace("https://mediaexpress.ro", "") || "/"}</td><td>{r.clicks}</td><td>{r.impressions}</td><td>{r.position.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold text-brand-navy">Indexare în Google (sitemap)</h2>
            {sm === null || sm.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Niciun sitemap trimis în Search Console sau acces lipsă.</p>
            ) : (
              <ul className="mt-2 text-sm">
                {sm.map((x) => (
                  <li key={x.cale}>
                    {x.cale.replace("https://mediaexpress.ro", "")}: <b>{x.indexate}</b> indexate din {x.trimise} trimise
                    {x.erori ? `, ${x.erori} erori` : ""} {x.ultima && `(citit de Google ${new Date(x.ultima).toLocaleDateString("ro-RO")})`}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold text-brand-navy">Vizite din motoarele AI (ChatGPT, Perplexity, Copilot…)</h2>
            {ga === null ? (
              <p className="mt-2 text-sm text-slate-500">
                Analytics nelegat: pune <code>GA4_PROPERTY_ID</code> în Railway și dă adresei indexerului acces „Cititor” în Google Analytics.
              </p>
            ) : aiSurse.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Nicio vizită din motoarele AI în ultimele 28 de zile.</p>
            ) : (
              <ul className="mt-2 text-sm">
                {aiSurse.map((g) => <li key={g.sursa}>{g.sursa}: {g.sesiuni} vizite, {g.conversii} acțiuni</li>)}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
