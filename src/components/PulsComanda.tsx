"use client";

import { useEffect, useState } from "react";

type D = { ok: boolean; cititori_30min: number; citiri_24h: number; fb: number | null };

/**
 * 28.12.2026 (owner: „o pui acolo la comandă… un magnet”) — un rând cu cifrele
 * live, lângă butonul și formularul de comandă. Fără date = nu apare nimic.
 */
export function PulsComanda({ className = "", faraFb = false }: { className?: string; faraFb?: boolean }) {
  const [d, setD] = useState<D | null>(null);
  useEffect(() => {
    let activ = true;
    const ia = () => {
      if (document.hidden) return;
      fetch("/api/live")
        .then((r) => r.json())
        .then((x: D) => {
          if (activ && x?.ok) setD(x);
        })
        .catch(() => {});
    };
    ia();
    const t = setInterval(ia, 60_000);
    return () => {
      activ = false;
      clearInterval(t);
    };
  }, []);
  if (!d) return null;
  const nr = (n: number) => n.toLocaleString("ro-RO");
  const acum = d.cititori_30min >= 40;
  const mil = d.fb && !faraFb ? Math.floor(d.fb / 1_000_000) : 0;
  return (
    <p className={`flex items-start justify-center gap-2 text-sm text-white/90 ${className}`}>
      <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
      </span>
      <span>
        <strong className="text-white">{nr(acum ? d.cititori_30min : d.citiri_24h)}</strong>{" "}
        {acum ? "cititori pe ziare în ultimele 30 de minute" : "citiri pe ziare în ultimele 24 de ore"}
        {mil >= 1 ? (
          <>
            {" · "}
            <strong className="text-white">
              {nr(mil)} {mil === 1 ? "milion" : mil >= 20 ? "de milioane" : "milioane"}
            </strong>{" "}
            de vizualizări pe Facebook în 28 de zile
          </>
        ) : null}
      </span>
    </p>
  );
}
