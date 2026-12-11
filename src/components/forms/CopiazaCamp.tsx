"use client";

import { useState } from "react";

/**
 * 11.12.2026 (owner: transfer din aplicația băncii) — omul plătește din
 * telefon și copia de mână IBAN-ul, suma, detaliile. Fiecare câmp se copiază
 * acum dintr-o atingere, ca să le lipească în aplicația băncii fără greșeli.
 */
export function CopiazaCamp({ valoare, eticheta = "Copiază" }: { valoare: string; eticheta?: string }) {
  const [copiat, setCopiat] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(valoare).then(
          () => {
            setCopiat(true);
            setTimeout(() => setCopiat(false), 2000);
          },
          () => undefined,
        );
      }}
      className="no-print ml-2 inline-flex shrink-0 items-center rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 hover:border-brand-navy"
    >
      {copiat ? "✓ Copiat" : eticheta}
    </button>
  );
}
