import { getTrafic } from "@/components/TraficRetea";
import { getLive } from "@/lib/live-retea";
import { PulsGrafic } from "@/components/PulsGrafic";

/**
 * 28.12.2026 (owner: „total, nu scrii toate ziarele… un grafic de la un puls,
 * cum urcă… pui vizualizările de pe Facebook”) — blocul „Rețeaua, acum”: doar
 * totaluri. Citirile: contorul ziarelor (live). Linia care urcă: vizitele pe
 * zi din Google Analytics, până ieri. Facebook: cifra din cronul rețelei.
 */
async function vizualizariFb(): Promise<number | null> {
  try {
    const r = await fetch(`${process.env.RETEA_URL || "https://botosaniexpres.ro"}/api/public/cifre`, { next: { revalidate: 3600 } });
    if (!r.ok) return null;
    const d = (await r.json()) as { pagini?: number; reach_30z?: number | string | null };
    const n = Number(d.reach_30z);
    return d.pagini && d.pagini <= 55 && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export async function PulsRetea() {
  const [t, live, fb] = await Promise.all([getTrafic(), getLive(), vizualizariFb()]);
  if (!t && !live) return null;
  return (
    <section className="bg-brand-navy text-white">
      <div className="container py-12 sm:py-14">
        <PulsGrafic zile={(t?.zile || []).map((z) => ({ zi: z.zi, vizite: z.vizite }))} liveInitial={live} fb={fb} />
      </div>
    </section>
  );
}
