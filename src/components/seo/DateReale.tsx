import { comenziRetea, eVanzare } from "@/lib/comenzi-retea";

/**
 * 13.12.2026 — date proprii, reale, pe paginile-ghid (Google cere conținut
 * „non-commodity"; AI-ul citează cifre concrete). Din comenzile Rețelei:
 * campanii publicate, articole apărute, firme. Nimic estimat. Dacă Rețeaua
 * nu răspunde, blocul nu apare.
 */
export async function DateReale() {
  const v = (await comenziRetea().catch(() => [])).filter(eVanzare);
  if (v.length < 10) return null;
  const articole = v.reduce((a, c) => a + (c.articole_live || 0), 0);
  const firme = new Set(v.map((c) => c.email || c.client.toLowerCase())).size;
  const prima = v.map((c) => c.creata_la).sort()[0]?.slice(0, 7);
  const deLa = prima ? new Date(prima + "-01T12:00:00").toLocaleDateString("ro-RO", { month: "long", year: "numeric" }) : "";
  const cifre = [
    { n: v.length.toLocaleString("ro-RO"), t: "campanii publicate" },
    { n: articole.toLocaleString("ro-RO"), t: "articole apărute în ziare" },
    { n: firme.toLocaleString("ro-RO"), t: "firme care au publicat" },
    { n: "50", t: "ziare proprii în rețea" },
  ];
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
      <h2 className="font-serif text-xl font-bold text-brand-navy">În cifre, de {deLa ? `din ${deLa}` : "la început"} până azi</h2>
      <dl className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        {cifre.map((c) => (
          <div key={c.t}>
            <dt className="text-3xl font-bold text-brand-red">{c.n}</dt>
            <dd className="text-sm text-slate-600">{c.t}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-500">Date din comenzile reale ale rețelei MediaExpres, actualizate automat.</p>
    </section>
  );
}
