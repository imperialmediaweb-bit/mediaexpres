"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * 30.11.2026 — comanda unui reseller (agentie care revinde): bifa + linkul de
 * raport fara numele MediaExpres (pe adresa unui ziar al retelei), de dat
 * clientului lui. Linkul apare cand campania exista in retea.
 */
export function ResellerBox({ id, activ, linkAlb }: { id: string; activ: boolean; linkAlb: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [copiat, setCopiat] = useState(false);
  async function comuta() {
    setBusy(true);
    await fetch(`/api/admin/materiale/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: activ ? "reseller_off" : "reseller" }),
    }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }
  return (
    <div className={`mt-4 rounded-xl border p-4 text-sm ${activ ? "border-violet-300 bg-violet-50" : "border-slate-200 bg-white"}`}>
      <label className="flex items-center gap-2 font-semibold text-brand-navy">
        <input type="checkbox" checked={activ} disabled={busy} onChange={comuta} />
        Comandă de reseller (raport fără numele nostru pentru clientul lui)
        {activ && <span className="rounded bg-violet-600 px-2 py-0.5 text-xs font-bold text-white">RESELLER</span>}
      </label>
      {activ && (
        <div className="mt-3">
          {linkAlb ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="break-all rounded bg-white px-2 py-1 text-xs">{linkAlb}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(linkAlb).then(() => {
                    setCopiat(true);
                    setTimeout(() => setCopiat(false), 2000);
                  });
                }}
                className="shrink-0 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                {copiat ? "✓ Copiat" : "Copiază linkul pentru clientul lui"}
              </button>
            </div>
          ) : (
            <p className="text-slate-600">Linkul fără marcă apare aici când pornește publicarea în rețea. Pleacă și singur, pe email, către reseller, în mesajul „campania a pornit”.</p>
          )}
        </div>
      )}
    </div>
  );
}
