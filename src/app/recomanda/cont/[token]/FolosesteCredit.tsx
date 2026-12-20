"use client";

import { useState } from "react";

/**
 * 20.12.2026 — partenerul își folosește câștigul ca reducere la o comandă a lui
 * (api/afiliati/credit). Apare doar când are ceva adunat.
 */
export function FolosesteCredit({ token, disponibil, pret }: { token: string; disponibil: number; pret: number }) {
  const maxim = Math.min(disponibil, pret);
  const [suma, setSuma] = useState(maxim);
  const [stare, setStare] = useState<"liber" | "trimit" | { suma: number; dePlata: number; linkComanda: string }>("liber");
  const [eroare, setEroare] = useState("");

  if (typeof stare === "object") {
    return (
      <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="font-semibold">Am rezervat {stare.suma} lei pentru comanda dumneavoastră.</p>
        <p className="mt-1">
          {stare.dePlata === 0
            ? "Comanda este acoperită integral, nu mai aveți nimic de plătit."
            : `Mai aveți de plătit doar ${stare.dePlata} lei, prin ordin de plată.`}{" "}
          V-am trimis pașii și pe email.
        </p>
        <a href={stare.linkComanda} className="mt-3 inline-block rounded-lg bg-brand-navy px-4 py-2 font-semibold text-white">
          Trimite comanda
        </a>
      </div>
    );
  }

  async function trimite() {
    setEroare("");
    if (!Number.isInteger(suma) || suma < 1 || suma > maxim) {
      setEroare(`Alegeți o sumă între 1 și ${maxim} lei.`);
      return;
    }
    if (!window.confirm(`Folosiți ${suma} lei din câștig ca reducere la o comandă? Suma se scade din ce aveți de primit.`)) return;
    setStare("trimit");
    try {
      const r = await fetch("/api/afiliati/credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, suma }),
      });
      const j = await r.json();
      if (!j.ok) {
        setEroare(j.error || "Nu am putut rezerva suma.");
        setStare("liber");
        return;
      }
      setStare({ suma: j.suma, dePlata: j.dePlata, linkComanda: j.linkComanda });
    } catch {
      setEroare("Nu am putut rezerva suma. Încercați din nou.");
      setStare("liber");
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <label className="text-sm text-slate-700">
        Sumă (lei):{" "}
        <input
          type="number"
          min={1}
          max={maxim}
          value={suma}
          onChange={(e) => setSuma(Math.round(Number(e.target.value)))}
          className="ml-1 w-24 rounded border border-slate-300 px-2 py-1.5"
        />
      </label>
      <button
        type="button"
        onClick={trimite}
        disabled={stare === "trimit"}
        className="rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
      >
        {stare === "trimit" ? "Se rezervă…" : "Folosesc suma la o comandă"}
      </button>
      {eroare && <p className="w-full text-sm font-medium text-brand-red">{eroare}</p>}
    </div>
  );
}
