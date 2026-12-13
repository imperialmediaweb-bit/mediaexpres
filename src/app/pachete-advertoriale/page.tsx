import type { Metadata } from "next";
import { GhidPagina } from "@/components/seo/GhidPagina";

/** 13.12.2026 — „pachete advertoriale" (poz. 12), „pachet advertoriale seo". */
const URL = "/pachete-advertoriale";
const RASPUNS =
  "Pachetele de advertoriale MediaExpres: Local (un ziar, 150 lei), 50 de ziare (500 lei), abonament lunar cu un articol pe toate cele 50 de ziare (400 lei pe lună) și pachete pentru agenții. Toate includ scrierea articolului dacă nu îl ai, linkuri permanente și raport.";

export const metadata: Metadata = {
  title: "Pachete advertoriale 2026: 1 ziar, 50 de ziare sau abonament lunar",
  description: RASPUNS.slice(0, 158),
  alternates: { canonical: URL },
  openGraph: { images: [{ url: "/ghid/pachete-advertoriale-ziar.webp", width: 1200, height: 800, alt: "Om care citește un ziar: pachete de advertoriale în 1 sau 50 de ziare" }] },
};

export default function Page() {
  return (
    <GhidPagina
      url={URL}
      eticheta="Pachete"
      h1="Pachete advertoriale"
      raspuns={RASPUNS}
      actualizat="2026-12-13"
      imagine={{ src: "/ghid/pachete-advertoriale-ziar.webp", alt: "Om care citește un ziar: pachete de advertoriale în 1 sau 50 de ziare", w: 1200, h: 800 }}
      sectiuni={[
        {
          h2: "Pachetele",
          tabel: {
            cap: ["Pachet", "Preț", "Pentru cine"],
            randuri: [
              ["Local: un ziar", "150 lei", "firme care vând într-un singur județ"],
              ["50 de ziare", "500 lei", "firme care vând în toată țara sau vor multe linkuri dintr-odată"],
              ["Abonament lunar", "400 lei / lună", "firme care vor apariții constante, lună de lună"],
              ["Agenții și reselleri", "preț de partener", "agenții care cumpără pentru clienții lor (vezi pagina Parteneri)"],
            ],
          },
        },
        {
          h2: "Ce intră în fiecare pachet",
          lista: [
            "Publicarea în ziarele din pachet, cu link spre site-ul tău.",
            "Scrierea articolului, dacă nu ai text, fără cost suplimentar.",
            "Distribuirea pe paginile de Facebook ale ziarelor.",
            "Raport cu toate linkurile (PDF, Excel, pagină online).",
          ],
        },
      ]}
      faq={[
        { q: "Care pachet e cel mai bun?", a: "Pentru o afacere locală, pachetul Local în ziarul județului. Pentru vizibilitate în toată țara și multe linkuri, pachetul de 50 de ziare. Pentru prezență constantă, abonamentul lunar." },
        { q: "Pot alege eu ziarele?", a: "Da, pe pagina Alege ziarele poți selecta doar ziarele care te interesează." },
        { q: "Aveți pachete pentru agenții?", a: "Da. Agențiile primesc preț de partener și raport fără numele nostru, pe pagina Parteneri." },
      ]}
      inrudite={[
        { href: "/pachete", t: "Toate pachetele, cu comandă" },
        { href: "/advertoriale-ieftine", t: "Advertoriale ieftine" },
        { href: "/alege-ziarele", t: "Alege singur ziarele" },
        { href: "/parteneri", t: "Pentru agenții" },
      ]}
    />
  );
}
