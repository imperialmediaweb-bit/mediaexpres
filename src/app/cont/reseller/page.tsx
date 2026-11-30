import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { orderSubmissions } from "@/db/schema";
import { campaniileDinRetea, domeniulRaportului } from "@/lib/retea";
import { campaniaComenzii } from "@/lib/raport-retea";
import { CopiazaLink } from "./CopiazaLink";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panou reseller", robots: { index: false, follow: false } };

/**
 * 30.11.2026 (owner) — panoul resellerului: comanda pentru clientii lui si ia,
 * pentru fiecare comanda, linkul de raport fara numele MediaExpres (pe adresa
 * unui ziar al retelei). Contul e cel obisnuit (/cont, link pe email).
 */
export default async function ResellerPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/cont/login?next=/cont/reseller");
  const email = session.user.email.toLowerCase();

  const comenzi = await db
    .select({
      id: orderSubmissions.id,
      ref: orderSubmissions.stripeSessionId,
      title: orderSubmissions.title,
      companyName: orderSubmissions.companyName,
      status: orderSubmissions.status,
      createdAt: orderSubmissions.createdAt,
      fbBoostPaper: orderSubmissions.fbBoostPaper,
      reseller: orderSubmissions.resellerFaraMarca,
    })
    .from(orderSubmissions)
    .where(sql`lower(${orderSubmissions.email}) = ${email}`)
    .orderBy(desc(orderSubmissions.createdAt))
    .limit(30);

  // O singura citire a retelei; fiecare campanie se leaga de o singura comanda
  // (intai dupa referinta exacta), ca doua comenzi sa nu primeasca acelasi link.
  const toate = (await campaniileDinRetea().catch(() => null)) || [];
  const folosite = new Set<string>();
  const linkuri = new Map<string, string>();
  for (const c of [...comenzi].reverse()) {
    const ramase = toate.filter((x) => !x.token || !folosite.has(x.token));
    const g = campaniaComenzii({ ref: c.ref || "", email, createdAt: c.createdAt }, ramase);
    if (g?.rand.token) {
      folosite.add(g.rand.token);
      linkuri.set(c.id, `${domeniulRaportului(c.fbBoostPaper || "România Expres")}/raport/${g.rand.token}`);
    }
  }
  const cuLink = comenzi.map((c) => ({ ...c, link: linkuri.get(c.id) ?? null }));

  const stare = (s: string) =>
    s === "pending_payment" ? "Așteaptă plata" : s === "published" ? "Publicată" : s === "paid" ? "Plătită, în publicare" : s;

  return (
    <section className="container max-w-4xl py-10">
      <p className="eyebrow text-brand-red">Panou reseller</p>
      <h1 className="mt-2 font-serif text-3xl font-bold text-brand-navy">Comenzile pentru clienții tăi</h1>
      <p className="mt-3 text-slate-600">
        Plătești 500 de lei pe comandă și vinzi la prețul tău. Pentru fiecare comandă ai aici linkul de raport în timp
        real <strong>fără numele nostru</strong>, pe care îl trimiți clientului.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/comanda/noua?pachet=promo-50&reseller=1" className="rounded-lg bg-brand-red px-5 py-3 font-bold text-white hover:bg-brand-red/90">
          Comandă nouă pentru un client
        </Link>
        <Link href="/parteneri" className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-brand-navy hover:bg-slate-50">
          Cum funcționează
        </Link>
      </div>

      <div className="mt-8 space-y-3">
        {cuLink.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-600">
            Nu ai încă nicio comandă pe {email}. Apasă „Comandă nouă pentru un client”.
          </p>
        )}
        {cuLink.map((c) => (
          <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-brand-navy">{c.title || "Comandă"}</p>
                <p className="text-xs text-slate-500">
                  {c.companyName ? `${c.companyName} · ` : ""}
                  {c.createdAt.toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" })} · {stare(c.status)}
                </p>
              </div>
              {c.reseller && <span className="rounded bg-violet-600 px-2 py-0.5 text-xs font-bold text-white">PENTRU CLIENT</span>}
            </div>
            <div className="mt-3">
              {c.link ? (
                <CopiazaLink link={c.link} />
              ) : (
                <p className="text-sm text-slate-500">Linkul fără marcă apare aici când pornește publicarea.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
