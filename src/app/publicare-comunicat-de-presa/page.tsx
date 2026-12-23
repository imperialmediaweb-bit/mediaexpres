import type { Metadata } from "next";
import { GhidPagina } from "@/components/seo/GhidPagina";

/** 13.12.2026 — „adaugă comunicat de presă" (49 afișări, poz. 9), „comunitat de presă finalizare proiect", „adaugă anunț finalizare proiect". */
const URL = "/publicare-comunicat-de-presa";
const TITLE = "Publicare comunicat de presă online în 50 de ziare, în 12 ore";
const RASPUNS =
  "Îți publicăm comunicatul de presă în ziare online reale: 200 lei într-un ziar local sau 500 lei în 50 de ziare (41 locale + 9 naționale), în cel mult 12 ore lucrătoare. Primești raport cu toate linkurile, bun ca dovadă și la proiectele cu fonduri europene.";

export const metadata: Metadata = {
  title: TITLE,
  description: RASPUNS.slice(0, 158),
  alternates: { canonical: URL },
  openGraph: { images: [{ url: "/ghid/publicare-comunicat-de-presa-ziar.webp", width: 1200, height: 675, alt: "Bărbat care citește ziarul în parc: comunicat de presă publicat în ziare online" }] },
};

export default function Page() {
  return (
    <GhidPagina
      url={URL}
      eticheta="Comunicate de presă"
      h1="Publicare comunicat de presă online"
      raspuns={RASPUNS}
      actualizat="2026-12-13"
      imagine={{ src: "/ghid/publicare-comunicat-de-presa-ziar.webp", alt: "Bărbat care citește ziarul în parc: comunicat de presă publicat în ziare online", w: 1200, h: 675 }}
      sectiuni={[
        {
          h2: "Cum adaugi un comunicat de presă",
          lista: [
            "Alegi unde apare: un ziar local (200 lei) sau 50 de ziare (500 lei).",
            "Trimiți textul, logo-ul și pozele. Dacă nu ai text, îl scriem noi, fără cost, sau îl faci gratuit cu generatorul nostru.",
            "Plătești cu cardul sau prin transfer bancar, cu factură.",
            "Publicăm în cel mult 12 ore lucrătoare și îți trimitem raportul cu linkurile.",
          ],
        },
        {
          h2: "Comunicat pentru finalizarea unui proiect cu fonduri europene",
          p: [
            "Proiectele finanțate prin PNRR sau alte programe europene au obligația de a anunța începerea și finalizarea în presă. Publicăm comunicatul în ziarul local al județului proiectului și primești linkul și raportul, ca dovadă pentru dosar. Comunicatul de proiect european costă 300 lei în ziarul județului (vezi pagina „Comunicat finalizare proiect PNRR” de mai jos)."
          ],
        },
        {
          h2: "Comparație: 50 de ziare dintr-o comandă vs. platformele cu catalog",
          tabel: {
            cap: ["", "MediaExpres", "Platforme cu catalog de site-uri"],
            randuri: [
              ["Preț", "500 lei pentru 50 de ziare (10 lei pe ziar)", "de obicei 45–150 lei pentru UN site"],
              ["Ce fel de site-uri", "ziare de știri reale, câte unul pe fiecare județ + 9 naționale", "amestec de site-uri de știri, bloguri și site-uri de nișă"],
              ["Text", "rescris unic pe fiecare ziar", "de obicei același text, sau plătești redactarea separat"],
              ["Scrierea articolului", "inclusă, dacă nu ai text", "de obicei cost suplimentar"],
              ["Termen", "maximum 12 ore lucrătoare", "1–3 zile sau mai mult"],
              ["Dovada", "raport cu toate linkurile (PDF, Excel, online)", "diferă de la o platformă la alta"],
            ],
          },
          p: ["Dacă ai nevoie de un site anume, dintr-o nișă precisă, o platformă cu catalog e alegerea potrivită. Dacă vrei să apari în presa locală din toată țara dintr-o singură comandă, 50 de ziare la 500 de lei costă cât 5–10 advertoriale pe un catalog."],
        },
        {
          h2: "Prețuri",
          tabel: {
            cap: ["Unde apare", "Preț", "Termen"],
            randuri: [
              ["Un ziar local (județul ales)", "200 lei", "12 ore lucrătoare"],
              ["50 de ziare online", "500 lei", "12 ore lucrătoare"],
            ],
          },
        },
      ]}
      faq={[
        { q: "Unde pot publica un comunicat de presă?", a: "În rețeaua MediaExpres: 41 de ziare online locale, câte unul pe județ, și 9 publicații naționale. Poți alege un singur ziar local sau toate cele 50." },
        { q: "Cât costă publicarea unui comunicat de presă?", a: "200 lei într-un ziar local și 500 lei în 50 de ziare online. Prețurile sunt finale, cu factură." },
        { q: "În cât timp apare comunicatul?", a: "În cel mult 12 ore lucrătoare de la plată și primirea materialelor." },
        { q: "Primesc dovada publicării pentru proiectul cu fonduri UE?", a: "Da. Primești linkul fiecărui articol și un raport PDF și Excel cu toate aparițiile." },
      ]}
      inrudite={[
        { href: "/comunicat-presa-finalizare-proiect-pnrr", t: "Comunicat finalizare proiect PNRR" },
        { href: "/generator-comunicat", t: "Generator gratuit de comunicat de presă" },
        { href: "/advertoriale", t: "Advertoriale în ziare online" },
        { href: "/ce-este-un-advertorial", t: "Ce este un advertorial" },
      ]}
    />
  );
}
