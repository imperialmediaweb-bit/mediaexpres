"use client";

import { useEffect, useState } from "react";
import { citesteSursaDinBrowser, propozitieSursaWhatsApp } from "@/lib/sursa";

/**
 * Propozitia de adaugat la mesajul pre-scris de WhatsApp („Am văzut oferta pe
 * Google.”), sau sir gol.
 *
 * Se citeste abia dupa montare: pe server nu exista cookie-ul, iar daca am
 * citi la prima randare pe client, HTML-ul de la server si cel din browser
 * ar diferi si React ar da eroare de hidratare.
 *
 * 12.12.2026 — cine a venit din reclama Google (are cookie-ul `me_gclid`)
 * primeste si un cod scurt („Cod: G48213.”), ca vanzarea din WhatsApp sa poata
 * fi trimisa la Google Ads (lib/google-clic.ts).
 */
export function useSursaWhatsApp(): string {
  const [propozitie, setPropozitie] = useState("");
  useEffect(() => {
    const baza = propozitieSursaWhatsApp(citesteSursaDinBrowser());
    setPropozitie(baza);
    if (!/(?:^|;\s*)me_gclid=/.test(document.cookie)) return;
    let viu = true;
    fetch("/api/google-clic", { method: "POST" })
      .then((r) => r.json())
      .then((d: { cod?: string | null }) => {
        if (viu && d?.cod && /^G\d{5}$/.test(d.cod)) setPropozitie(`${baza} Cod: ${d.cod}.`);
      })
      .catch(() => {});
    return () => {
      viu = false;
    };
  }, []);
  return propozitie;
}
