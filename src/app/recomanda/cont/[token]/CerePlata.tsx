"use client";

import { useState } from "react";

/** 20.12.2026 — butonul cu care partenerul cere plata (api/afiliati/cerere-plata). */
export function CerePlata({ token, suma, eticheta }: { token: string; suma: number; eticheta: string }) {
  const [stare, setStare] = useState<"liber" | "trimit" | "gata">("liber");
  const [eroare, setEroare] = useState("");

  if (stare === "gata") {
    return (
      <p className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
        Am înregistrat cererea pentru {suma} lei. V-am trimis și un email cu pașii următori.
      </p>
    );
  }

  async function cere() {
    setEroare("");
    if (!window.confirm(`Cereți plata a ${suma} lei?`)) return;
    setStare("trimit");
    try {
      const r = await fetch("/api/afiliati/cerere-plata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const j = await r.json();
      if (!j.ok) {
        setEroare(j.error || "Nu am putut înregistra cererea.");
        setStare("liber");
        return;
      }
      setStare("gata");
    } catch {
      setEroare("Nu am putut înregistra cererea. Încercați din nou.");
      setStare("liber");
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={cere}
        disabled={stare === "trimit"}
        className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
      >
        {stare === "trimit" ? "Se trimite…" : eticheta}
      </button>
      {eroare && <p className="mt-2 text-sm font-medium text-brand-red">{eroare}</p>}
    </div>
  );
}
