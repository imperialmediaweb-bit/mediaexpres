import { getTrafic } from "@/components/TraficRetea";
import { getLive, vizualizariFb } from "@/lib/live-retea";
import { PulsGrafic } from "@/components/PulsGrafic";

/**
 * 28.12.2026 (owner: „total, nu scrii toate ziarele… un grafic de la un puls,
 * cum urcă… pui vizualizările de pe Facebook”) — blocul „Rețeaua, acum”: doar
 * totaluri. Citirile: contorul ziarelor (live). Linia care urcă: vizitele pe
 * zi din Google Analytics, până ieri. Facebook: cifra din cronul rețelei.
 */
export async function PulsRetea({ buton }: { buton: React.ReactNode }) {
  const [t, live, fb] = await Promise.all([getTrafic(), getLive(), vizualizariFb()]);
  if (!t && !live) return null;
  return (
    <section className="bg-brand-navy text-white">
      <div className="container py-12 sm:py-14">
        <PulsGrafic zile={(t?.zile || []).map((z) => ({ zi: z.zi, vizite: z.vizite }))} liveInitial={live} fb={fb} buton={buton} />
      </div>
    </section>
  );
}
