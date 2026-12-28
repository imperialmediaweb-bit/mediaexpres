"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Live } from "@/lib/live-retea";

type Zi = { zi: string; vizite: number };

const nr = (n: number) => n.toLocaleString("ro-RO");
const ziScurt = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${Number(d)}.${m}`;
};
/** Sub pragul ăsta (noaptea) cifra de „acum” nu se arată; rămân ultimele 24 de ore. */
const PRAG_ACUM = 40;

/** Linia care urcă: vizitele pe zi, cu vârfuri de puls desenate de la un capăt la altul. */
function LiniaCareUrca({ zile }: { zile: Zi[] }) {
  const W = 720;
  const H = 220;
  const max = Math.max(...zile.map((z) => z.vizite)) * 1.08;
  const p = zile.map((z, i) => [16 + (i * (W - 48)) / (zile.length - 1), H - (z.vizite / max) * (H - 20)] as const);
  const linie = p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [ux, uy] = p[p.length - 1];
  const ultima = zile[zile.length - 1];
  return (
    <svg
      viewBox={`0 0 ${W} ${H + 26}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Vizite pe zi în rețea: ${nr(zile[0].vizite)} pe ${ziScurt(zile[0].zi)}, ${nr(ultima.vizite)} pe ${ziScurt(ultima.zi)}`}
    >
      <defs>
        <linearGradient id="puls-sub" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D7263D" stopOpacity=".45" />
          <stop offset="1" stopColor="#D7263D" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${linie} L${ux} ${H} L16 ${H} Z`} fill="url(#puls-sub)" />
      <path d={linie} pathLength={1} fill="none" stroke="#FF4D63" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" className="puls-linie" />
      <circle cx={ux} cy={uy} r={8} fill="#FF4D63" className="puls-unda" style={{ transformOrigin: `${ux}px ${uy}px` }} />
      <circle cx={ux} cy={uy} r={7} fill="#fff" />
      <text x={ux + 6} y={Math.max(uy - 18, 14)} textAnchor="end" fill="#fff" fontSize={20} fontWeight={700}>
        {nr(ultima.vizite)} vizite pe {ziScurt(ultima.zi)}
      </text>
      {[0, Math.floor((zile.length - 1) / 2), zile.length - 1].map((i) => (
        <text key={i} x={p[i][0]} y={H + 20} textAnchor={i === 0 ? "start" : i === zile.length - 1 ? "end" : "middle"} fill="#ffffff99" fontSize={14}>
          {ziScurt(zile[i].zi)}
        </text>
      ))}
    </svg>
  );
}

/** Pulsul: citirile din fiecare minut al ultimei ore, ca pe un monitor de inimă. */
function PulsMinute({ minute }: { minute: number[] }) {
  const W = 720;
  const H = 70;
  const max = Math.max(...minute, 1);
  const pas = W / minute.length;
  let d = `M0 ${H - 8}`;
  minute.forEach((n, i) => {
    const x = i * pas;
    const h = (n / max) * (H - 16);
    d += ` L${(x + pas * 0.25).toFixed(1)} ${H - 8} L${(x + pas * 0.5).toFixed(1)} ${(H - 8 - h).toFixed(1)} L${(x + pas * 0.7).toFixed(1)} ${(H - 8 + Math.min(6, h * 0.15)).toFixed(1)} L${(x + pas).toFixed(1)} ${H - 8}`;
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-14 w-full sm:h-16" aria-hidden="true">
      <path d={d} fill="none" stroke="#34d399" strokeOpacity={0.35} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <path d={d} pathLength={1} fill="none" stroke="#34d399" strokeWidth={2.5} vectorEffect="non-scaling-stroke" className="puls-trece" />
    </svg>
  );
}

function Cifra({ valoare, eticheta, verde }: { valoare: string; eticheta: string; verde?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-2 font-serif text-3xl font-bold tabular-nums lining-nums text-brand-gold sm:text-4xl">
        {verde ? (
          <span className="relative flex h-3 w-3" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400" />
          </span>
        ) : null}
        {valoare}
      </div>
      <div className="mt-1 text-sm text-white/75">{eticheta}</div>
    </div>
  );
}

export function PulsGrafic({ zile, liveInitial, fb, buton }: { zile: Zi[]; liveInitial: Live | null; fb: number | null; buton: ReactNode }) {
  const [live, setLive] = useState<Live | null>(liveInitial);

  useEffect(() => {
    let activ = true;
    const ia = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/live");
        const d = await r.json();
        if (activ && d?.ok) setLive(d as Live);
      } catch {
        /* rămâne ultima cifră bună */
      }
    };
    ia();
    const t = setInterval(ia, 60_000);
    return () => {
      activ = false;
      clearInterval(t);
    };
  }, []);

  const saptamana = zile.length >= 14 ? zile.slice(-7).reduce((s, z) => s + z.vizite, 0) : 0;
  const dinainte = zile.length >= 14 ? zile.slice(-14, -7).reduce((s, z) => s + z.vizite, 0) : 0;
  const crestere = dinainte > 0 ? Math.round(((saptamana - dinainte) / dinainte) * 100) : 0;

  return (
    <div>
      <style>{`
        .puls-linie{stroke-dasharray:1;animation:pulsLinie 2.4s ease-out both}
        .puls-unda{animation:pulsUnda 1.4s ease-out infinite}
        .puls-trece{stroke-dasharray:.16 .84;animation:pulsTrece 4s linear infinite}
        @keyframes pulsLinie{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
        @keyframes pulsUnda{from{transform:scale(1);opacity:.8}to{transform:scale(3.4);opacity:0}}
        @keyframes pulsTrece{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
        @media (prefers-reduced-motion:reduce){.puls-linie,.puls-unda{animation:none}.puls-trece{animation:none;stroke-dasharray:none}}
      `}</style>
      {fb && fb >= 1_000_000 ? (
        <h2 className="font-serif text-3xl font-bold lining-nums leading-tight sm:text-4xl">
          <span className="block text-6xl tabular-nums lining-nums text-brand-gold sm:text-7xl">
            {nr(Math.floor(fb / 1_000_000))} {Math.floor(fb / 1_000_000) >= 20 ? "de milioane" : "milioane"}
          </span>
          <span className="mt-2 block">de vizualizări pe Facebook în ultimele 28 de zile</span>
        </h2>
      ) : (
        <h2 className="font-serif text-3xl font-bold sm:text-4xl">Rețeaua, acum</h2>
      )}
      <p className="mt-2 text-base text-white/80">Total pe toate ziarele din rețea, acolo unde apare și articolul tău.</p>

      <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-3">
        {live && live.cititori_30min >= PRAG_ACUM ? <Cifra verde valoare={nr(live.cititori_30min)} eticheta="cititori în ultimele 30 de minute" /> : null}
        {live ? <Cifra valoare={nr(live.citiri_24h)} eticheta="citiri în ultimele 24 de ore" /> : null}
        {saptamana ? (
          <Cifra
            valoare={nr(saptamana)}
            eticheta={crestere >= 5 ? `vizite în ultimele 7 zile, +${crestere}% față de săptămâna dinainte` : "vizite în ultimele 7 zile"}
          />
        ) : null}
      </div>

      {live ? (
        <div className="mt-6">
          <PulsMinute minute={live.minute} />
          <p className="mt-1 text-xs text-white/65">Citirile din fiecare minut, în ultima oră</p>
        </div>
      ) : null}

      {zile.length >= 14 ? (
        <div className="mx-auto mt-6 max-w-3xl">
          <LiniaCareUrca zile={zile} />
          <p className="mt-1 text-xs text-white/65">Vizite pe zi, ultimele {zile.length} de zile</p>
        </div>
      ) : null}
      <div className="mt-8 rounded-2xl border border-brand-gold/60 bg-white/5 p-5 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-7">
        <div>
          <p className="font-serif text-2xl font-bold leading-snug lining-nums sm:text-3xl">
            Pune-ți firma în toate cele 50 de ziare cu <span className="whitespace-nowrap text-brand-gold">500 de lei</span>
          </p>
          <p className="mt-2 text-sm text-white/80">
            Publicat în 12 ore lucrătoare sau îți dăm banii înapoi. N-ai articolul? Îl scriem noi, fără cost.
          </p>
        </div>
        <div className="mt-5 shrink-0 sm:mt-0">{buton}</div>
      </div>
      <p className="mt-4 text-xs text-white/60">Vizite: Google Analytics, până ieri. Citiri live: contorul ziarelor, fără roboți.</p>
    </div>
  );
}
