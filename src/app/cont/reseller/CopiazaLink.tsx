"use client";

import { useState } from "react";

export function CopiazaLink({ link }: { link: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <code className="break-all rounded bg-slate-50 px-2 py-1 text-xs text-slate-700">{link}</code>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(link).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); })}
          className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white"
        >
          {ok ? "✓ Copiat" : "Copiază linkul pentru client"}
        </button>
        <a href={link} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-brand-navy">
          Deschide
        </a>
      </div>
    </div>
  );
}
