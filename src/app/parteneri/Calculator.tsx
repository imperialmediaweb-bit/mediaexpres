"use client";

import { useState } from "react";

/** 30.11.2026 — calculatorul partenerului: pretul lui, comenzile lui, castigul lui. Noi: 500 lei/comanda. */
export function Calculator() {
  const [pret, setPret] = useState(800);
  const [comenzi, setComenzi] = useState(4);
  const pePeComanda = Math.max(0, pret - 500);
  const lunar = pePeComanda * comenzi;
  const lei = (n: number) => `${n.toLocaleString("ro-RO")} lei`;
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur">
      <p className="text-xs font-bold uppercase tracking-widest text-brand-gold">Calculează-ți câștigul</p>
      <label className="mt-5 block text-sm text-white/80">
        Vinzi clientului cu <strong className="text-white">{lei(pret)}</strong>
        <input type="range" min={500} max={2000} step={50} value={pret} onChange={(e) => setPret(Number(e.target.value))} className="mt-2 w-full accent-[#E4002B]" />
      </label>
      <label className="mt-4 block text-sm text-white/80">
        Comenzi pe lună: <strong className="text-white">{comenzi}</strong>
        <input type="range" min={1} max={30} value={comenzi} onChange={(e) => setComenzi(Number(e.target.value))} className="mt-2 w-full accent-[#E4002B]" />
      </label>
      <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
        <div className="flex justify-between"><span className="text-white/70">Ne plătești pe comandă</span><span>500 lei</span></div>
        <div className="flex justify-between"><span className="text-white/70">Câștigi pe comandă</span><span>{lei(pePeComanda)}</span></div>
        <div className="flex items-end justify-between pt-2">
          <span className="text-white">Câștig pe lună</span>
          <strong className="font-serif text-3xl text-brand-gold">{lei(lunar)}</strong>
        </div>
      </div>
      <p className="mt-3 text-xs text-white/55">Calcul orientativ. Prețul către client și numărul de comenzi le stabilești tu.</p>
    </div>
  );
}
