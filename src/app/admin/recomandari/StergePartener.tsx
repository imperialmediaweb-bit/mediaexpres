"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Șterge un partener fără nicio comandă (probă, înscriere din greșeală). */
export function StergePartener({ afiliatId, nume }: { afiliatId: number; nume: string }) {
  const [eroare, setEroare] = useState("");
  const router = useRouter();
  async function sterge() {
    if (!window.confirm(`Ștergeți partenerul „${nume}”? Linkul lui nu va mai funcționa.`)) return;
    const r = await fetch("/api/admin/afiliati/sterge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ afiliatId }),
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) setEroare(j.error || "Nu s-a putut șterge");
    else router.refresh();
  }
  return (
    <>
      <button type="button" onClick={sterge} className="text-xs font-semibold text-slate-500 underline hover:text-brand-red">
        șterge
      </button>
      {eroare && <span className="ml-2 text-xs text-brand-red">{eroare}</span>}
    </>
  );
}
