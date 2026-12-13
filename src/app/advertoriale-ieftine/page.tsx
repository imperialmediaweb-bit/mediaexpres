import type { Metadata } from "next";
import { GhidPagina } from "@/components/seo/GhidPagina";

/** 13.12.2026 — „advertoriale ieftine" (poz. 45), „advertoriale seo ieftine". */
const URL = "/advertoriale-ieftine";
const RASPUNS =
  "Cel mai ieftin mod de a apărea în multe ziare: 500 lei pentru 50 de ziare online (10 lei pe ziar), cu text unic pe fiecare și raport cu toate linkurile. Pentru un singur ziar local, 150 lei. Ieftin are sens doar dacă ziarele sunt reale, au știri zilnice, iar articolul rămâne online permanent.";

export const metadata: Metadata = {
  title: "Advertoriale ieftine: 10 lei pe ziar, în 50 de ziare reale",
  description: RASPUNS.slice(0, 158),
  alternates: { canonical: URL },
  openGraph: { images: [{ url: "/ghid/advertoriale-ieftine-cititor-surprins.webp", width: 1200, height: 800, alt: "Cititor surprins în fața unui ziar: advertoriale ieftine, 10 lei pe ziar" }] },
};

export default function Page() {
  return (
    <GhidPagina
      url={URL}
      eticheta="Advertoriale ieftine"
      h1="Advertoriale ieftine, dar în ziare reale"
      raspuns={RASPUNS}
      actualizat="2026-12-13"
      imagine={{ src: "/ghid/advertoriale-ieftine-cititor-surprins.webp", alt: "Cititor surprins în fața unui ziar: advertoriale ieftine, 10 lei pe ziar", w: 1200, h: 800 }}
      sectiuni={[
        {
          h2: "Cât costă la noi",
          tabel: {
            cap: ["Pachet", "Preț", "Preț pe ziar"],
            randuri: [
              ["50 de ziare online", "500 lei", "10 lei"],
              ["Un ziar local", "150 lei", "150 lei"],
              ["Abonament lunar, 50 de ziare", "400 lei / lună", "8 lei"],
            ],
          },
        },
        {
          h2: "Cum recunoști un advertorial ieftin care NU merită",
          lista: [
            "Site-ul nu are știri noi în fiecare zi, ci doar articole plătite.",
            "Articolul se șterge după câteva luni.",
            "Nu primești linkul exact al articolului publicat.",
            "Același text e pus identic pe zeci de site-uri.",
          ],
        },
        {
          h2: "De ce putem fi ieftini",
          p: [
            "Ziarele sunt ale noastre: 41 de ziare locale, câte unul pe județ, și 9 naționale. Nu plătim intermediari, așa că prețul pe ziar e mic, iar publicarea se face în cel mult 12 ore lucrătoare.",
          ],
        },
      ]}
      faq={[
        { q: "Care e cel mai ieftin advertorial?", a: "La MediaExpres, 10 lei pe ziar, în pachetul de 50 de ziare la 500 lei. Un singur ziar local costă 150 lei." },
        { q: "Advertorialele ieftine ajută la SEO?", a: "Ajută dacă sunt în site-uri reale, cu text unic și linkuri permanente. Nu promitem poziții în Google: vindem apariții verificabile în presă." },
        { q: "Scrieți voi articolul?", a: "Da, fără cost suplimentar, pe baza site-ului firmei. Îl verifici înainte de publicare." },
      ]}
      inrudite={[
        { href: "/advertoriale", t: "Advertoriale în ziare online" },
        { href: "/cat-costa-un-advertorial", t: "Cât costă un advertorial în 2026" },
        { href: "/pachete-advertoriale", t: "Pachete advertoriale" },
        { href: "/reteaua-noastra", t: "Cele 50 de ziare" },
      ]}
    />
  );
}
