"use client";

import { useEffect } from "react";

/**
 * 11.12.2026 (owner: „să vezi unde e problema, să urmărești"): din 137 de oameni
 * veniți din reclama de Facebook pe /oferta-500, doar 4 au început comanda.
 * Măsurăm cât derulează și pe ce apasă, în aceeași pâlnie ca formularul
 * (lib/funnel-comanda.ts, /api/admin/funnel-comanda). Același sid ca formularul.
 */
type Pas =
  | "oferta_deschis" | "oferta_10s" | "oferta_30s"
  | "oferta_25" | "oferta_50" | "oferta_75" | "oferta_100"
  | "oferta_click_comanda" | "oferta_click_card" | "oferta_click_whatsapp"
  | "oferta_click_ziare" | "oferta_click_articol" | "oferta_click_raport"
  | "oferta_click_intrebari" | "oferta_click_chat" | "oferta_click_abonament";

function sid(): string {
  let v = "";
  try { v = sessionStorage.getItem("me_sid") || ""; } catch { /* privat */ }
  if (!v) {
    v = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 20);
    try { sessionStorage.setItem("me_sid", v); } catch { /* privat */ }
  }
  return v;
}

function clasifica(el: HTMLElement): Pas | null {
  const a = el.closest("a,button") as HTMLElement | null;
  if (!a) return null;
  const t = (a.innerText || a.getAttribute("aria-label") || "").toLowerCase();
  const href = a.getAttribute("href") || "";
  if (/plătesc acum/.test(t)) return "oferta_click_card";
  if (/comandă acum|comanda acum|completez comanda/.test(t) || href.startsWith("/comanda")) return "oferta_click_comanda";
  if (href.includes("wa.me") || /whatsapp/.test(t)) return "oferta_click_whatsapp";
  if (href.includes("/raport") || /raport/.test(t)) return "oferta_click_raport";
  if (/cum arată un articol|vezi campania|articolele publicate/.test(t)) return "oferta_click_articol";
  if (href.includes("lista-ziare") || /ziare/.test(t)) return "oferta_click_ziare";
  if (href.includes("intrebari") || /întrebare/.test(t)) return "oferta_click_intrebari";
  if (/abonament/.test(t)) return "oferta_click_abonament";
  if (/chat/.test(t) || a.getAttribute("aria-label")?.toLowerCase().includes("chat")) return "oferta_click_chat";
  return null;
}

export function UrmarireOferta() {
  useEffect(() => {
    const trimise = new Set<string>();
    const s = sid();
    const pas = (p: Pas) => {
      if (trimise.has(p)) return;
      trimise.add(p);
      try {
        void fetch("/api/comanda/pas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sid: s, pas: p }),
          keepalive: true,
        }).catch(() => undefined);
      } catch { /* masuratoarea nu strica pagina */ }
    };
    pas("oferta_deschis");
    const t10 = setTimeout(() => pas("oferta_10s"), 10_000);
    const t30 = setTimeout(() => pas("oferta_30s"), 30_000);
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (h <= 0) return;
      const p = (window.scrollY / h) * 100;
      if (p >= 25) pas("oferta_25");
      if (p >= 50) pas("oferta_50");
      if (p >= 75) pas("oferta_75");
      if (p >= 97) pas("oferta_100");
    };
    const onClick = (e: MouseEvent) => {
      const p = e.target instanceof HTMLElement ? clasifica(e.target) : null;
      if (p) pas(p);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      clearTimeout(t10);
      clearTimeout(t30);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}
