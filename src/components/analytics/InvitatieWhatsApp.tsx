"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { SITE } from "@/data/site";
import { useSursaWhatsApp } from "@/hooks/useSursaWhatsApp";

/**
 * 11.12.2026 (owner: „să nu plece omul fără să comande… WhatsApp"): pe
 * /oferta-500 aproape toți pleacă fără să apese ceva. O singură dată pe
 * vizită — după 35 de secunde fără niciun clic pe comandă, sau când vrea să
 * plece (mouse-ul iese sus pe calculator; derulare rapidă înapoi sus pe
 * telefon) — îi arătăm o invitație la WhatsApp, cu mesajul gata scris.
 * Nimic nu pleacă automat: omul ne scrie el.
 */
const CHEIE = "me_invitatie_wa";

function trimitePas(pas: string) {
  try {
    const sid = sessionStorage.getItem("me_sid") || "";
    if (!sid) return;
    void fetch("/api/comanda/pas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sid, pas }),
      keepalive: true,
    }).catch(() => undefined);
  } catch { /* privat */ }
}

export function InvitatieWhatsApp() {
  const [vizibil, setVizibil] = useState(false);
  // 14.12.2026 (owner: „da") — de unde a venit (Facebook / Google + cod G…), ca la formular.
  const sursa = useSursaWhatsApp();
  const aActionat = useRef(false);

  useEffect(() => {
    // O singură fereastră pe vizită: dacă a apărut deja fereastra veche de
    // plecare (ExitIntentPopup), nu mai venim și noi peste ea.
    try { if (sessionStorage.getItem(CHEIE) || sessionStorage.getItem("me_exit_intent_shown") === "1") return; } catch { /* privat */ }
    const arata = () => {
      if (aActionat.current) return;
      try {
        if (sessionStorage.getItem(CHEIE) || sessionStorage.getItem("me_exit_intent_shown") === "1") return;
        sessionStorage.setItem(CHEIE, "1");
        // Și fereastra veche să nu mai apară după noi.
        sessionStorage.setItem("me_exit_intent_shown", "1");
      } catch { /* privat */ }
      setVizibil(true);
      trimitePas("oferta_invitatie_aratata");
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a,button") as HTMLElement | null;
      if (!a) return;
      const t = (a.innerText || "").toLowerCase();
      const href = a.getAttribute("href") || "";
      if (/comandă acum|plătesc acum|whatsapp/.test(t) || href.startsWith("/comanda") || href.includes("wa.me")) aActionat.current = true;
    };
    const timer = setTimeout(arata, 35_000);
    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 0) arata();
    };
    let maxScroll = 0;
    let ultimY = window.scrollY;
    let ultimT = Date.now();
    const onScroll = () => {
      const y = window.scrollY;
      const now = Date.now();
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (h > 0) maxScroll = Math.max(maxScroll, y / h);
      // Pe telefon: a citit măcar o treime și urcă repede înapoi = caută să plece.
      const viteza = (ultimY - y) / Math.max(1, now - ultimT);
      if (maxScroll > 0.33 && viteza > 3 && y < 800) arata();
      ultimY = y;
      ultimT = now;
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("mouseout", onMouseOut);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (!vizibil) return null;
  const text = `Bună ziua! Am văzut oferta de 500 lei pentru publicarea în 50 de ziare și aș vrea câteva detalii.${sursa ? ` ${sursa}` : ""}`;
  return (
    <div
      role="dialog"
      aria-label="Scrie-ne pe WhatsApp"
      className="fixed bottom-24 left-4 right-4 z-[60] mx-auto max-w-md rounded-2xl border border-green-200 bg-white p-4 shadow-2xl lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0"
    >
      <button
        type="button"
        aria-label="Închide"
        onClick={() => { setVizibil(false); trimitePas("oferta_invitatie_inchisa"); }}
        className="absolute right-2 top-2 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="pr-6 text-base font-semibold text-slate-900">Ai o întrebare înainte să comanzi?</p>
      <p className="mt-1 text-sm text-slate-600">
        Scrie-ne pe WhatsApp — îți răspundem repede. Sau comandă direct aici, pe chat: te ajutăm pas cu pas, durează 2 minute.
      </p>
      <a
        href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => { trimitePas("oferta_invitatie_whatsapp"); setVizibil(false); }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-base font-semibold text-white hover:bg-[#1ebe5b]"
      >
        💬 Scrie-ne pe WhatsApp
      </a>
      <button
        type="button"
        onClick={() => {
          trimitePas("oferta_invitatie_chat");
          setVizibil(false);
          window.dispatchEvent(new Event("me:deschide-chat"));
        }}
        className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-800 hover:border-slate-500"
      >
        Comandă aici, pe chat, pas cu pas
      </button>
    </div>
  );
}
