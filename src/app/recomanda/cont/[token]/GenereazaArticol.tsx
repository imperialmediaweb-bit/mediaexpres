"use client";

import { useState } from "react";

interface Articol {
  id: number;
  titlu: string;
  text: string;
}

/**
 * 20.12.2026 — articol unic pentru partener (api/afiliati/articol): fiecare apăsare scrie un
 * text nou, doar pentru el, cu linkul lui la final. Cele generate rămân în listă.
 */
export function GenereazaArticol({
  token,
  unghiuri,
  initiale,
}: {
  token: string;
  unghiuri: { id: string; nume: string }[];
  initiale: Articol[];
}) {
  const [unghi, setUnghi] = useState(unghiuri[0]?.id || "general");
  const [lista, setLista] = useState<Articol[]>(initiale);
  const [stare, setStare] = useState<"liber" | "scriu">("liber");
  const [eroare, setEroare] = useState("");
  const [copiat, setCopiat] = useState(0);

  async function genereaza() {
    setEroare("");
    setStare("scriu");
    try {
      const r = await fetch("/api/afiliati/articol", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, unghi }),
      });
      const j = await r.json();
      if (!j.ok) setEroare(j.error || "Nu am putut genera articolul.");
      else setLista([j.articol, ...lista]);
    } catch {
      setEroare("Nu am putut genera articolul. Încercați din nou.");
    }
    setStare("liber");
  }

  async function copiaza(a: Articol) {
    try {
      await navigator.clipboard.writeText(`${a.titlu}\n\n${a.text}`);
      setCopiat(a.id);
      setTimeout(() => setCopiat(0), 2000);
    } catch {
      /* textul rămâne vizibil pentru copiere de mână */
    }
  }

  return (
    <div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <select value={unghi} onChange={(e) => setUnghi(e.target.value)} className="rounded border border-slate-300 px-2 py-2 text-sm">
          {unghiuri.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nume}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={genereaza}
          disabled={stare === "scriu"}
          className="rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
        >
          {stare === "scriu" ? "Se scrie articolul…" : "Scrie-mi un articol unic"}
        </button>
      </div>
      {eroare && <p className="mt-2 text-sm font-medium text-brand-red">{eroare}</p>}
      {lista.map((a) => (
        <details key={a.id} className="mt-3 rounded-lg border border-slate-200 p-3" open={a.id === lista[0]?.id}>
          <summary className="cursor-pointer text-sm font-semibold text-brand-navy">{a.titlu}</summary>
          <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{a.text}</p>
          <button className="mt-2 text-sm font-semibold text-brand-red" onClick={() => copiaza(a)}>
            {copiat === a.id ? "Copiat ✓" : "Copiază articolul"}
          </button>
        </details>
      ))}
    </div>
  );
}
