import type { Metadata } from "next";
import { GhidPagina } from "@/components/seo/GhidPagina";

/** 13.12.2026 — „advertoriale" (101 afișări/28 zile, poz. 53), „advertoriale plătite", „ieftine", „online", „pe bloguri" (Search Console). */
const URL = "/advertoriale";
const TITLE = "Advertoriale în ziare online: prețuri, pachete și publicare în 12 ore";
const RASPUNS =
  "Advertorialele se publică la MediaExpres în ziare online reale: 200 lei într-un ziar local, 500 lei în 50 de ziare (41 locale + 9 naționale) sau 400 lei pe lună cu abonament. Articolul rămâne online permanent, cu linkuri spre site-ul tău, și primești raport cu toate linkurile.";

export const metadata: Metadata = {
  title: TITLE,
  description: RASPUNS.slice(0, 158),
  alternates: { canonical: URL },
  openGraph: { images: [{ url: "/ghid/advertoriale-in-ziare-online.webp", width: 800, height: 1200, alt: "Om de afaceri care ține un ziar împăturit: advertoriale publicate în ziare online" }] },
};

export default function Page() {
  return (
    <GhidPagina
      url={URL}
      eticheta="Advertoriale"
      h1="Advertoriale în ziare online"
      raspuns={RASPUNS}
      actualizat="2026-12-13"
      imagine={{ src: "/ghid/advertoriale-in-ziare-online.webp", alt: "Om de afaceri care ține un ziar împăturit: advertoriale publicate în ziare online", w: 800, h: 1200 }}
      sectiuni={[
        {
          h2: "Prețuri advertoriale",
          tabel: {
            cap: ["Pachet", "Preț", "Ce primești"],
            randuri: [
              ["Un ziar local", "200 lei", "Articol în ziarul online al județului ales + distribuire pe pagina lui de Facebook"],
              ["50 de ziare online", "500 lei", "41 de ziare locale (câte unul pe județ) + 9 naționale, text rescris diferit pe fiecare, raport cu 50 de linkuri"],
              ["Abonament lunar", "400 lei / lună", "Un articol nou în fiecare lună pe toate cele 50 de ziare + banner 7 zile"],
            ],
          },
          p: ["Prețurile sunt finale, cu factură. Firma nu este plătitoare de TVA."],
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
          h2: "Ce sunt advertorialele plătite",
          p: [
            "Un advertorial este un articol plătit, scris ca o știre sau ca un material informativ, care prezintă o firmă, un produs sau un eveniment și apare într-o publicație. Spre deosebire de un banner, cititorul primește informație, iar site-ul firmei primește un link dintr-un ziar.",
          ],
        },
        {
          h2: "Advertoriale ieftine: când merită",
          lista: [
            "Publicația e reală: are știri noi în fiecare zi, nu doar articole plătite.",
            "Articolul rămâne online permanent, la adresă proprie.",
            "Primești linkul exact al fiecărui articol, ca să verifici singur.",
            "Textul nu e copiat identic pe zeci de site-uri: la noi e rescris diferit pe fiecare ziar.",
          ],
        },
        {
          h2: "Cum publici un advertorial la noi",
          lista: [
            "Alegi pachetul și plătești cu cardul sau prin transfer bancar.",
            "Trimiți articolul, pozele și linkurile, sau ne dai doar site-ul și îl scriem noi, fără cost.",
            "Publicăm în cel mult 12 ore lucrătoare, pe toate ziarele din pachet.",
            "Primești raportul cu toate linkurile, pe e-mail și online.",
          ],
        },
      ]}
      faq={[
        { q: "Cât costă un advertorial?", a: "200 lei într-un ziar local, 500 lei în 50 de ziare online (10 lei pe ziar) și 400 lei pe lună cu abonamentul de un articol lunar pe toate cele 50 de ziare." },
        { q: "În ce ziare apar advertorialele?", a: "În rețeaua MediaExpres: 41 de ziare online locale, câte unul pe județ (de exemplu Botoșani Expres, Iași Expres, Cluj Expres), și 9 publicații naționale. Lista completă e pe pagina Rețeaua noastră." },
        { q: "Linkurile din advertoriale sunt dofollow?", a: "Da. Linkurile spre site-ul clientului sunt puse exact unde le-a cerut clientul și rămân permanent în articol." },
        { q: "Cât rămân advertorialele online?", a: "Permanent. Articolele nu se șterg după o perioadă." },
        { q: "Promiteți poziții în Google?", a: "Nu. Vindem apariții reale în presă, verificabile, cu linkuri permanente. Poziția în Google depinde de mulți factori pe care nu îi controlăm." },
      ]}
      inrudite={[
        { href: "/cat-costa-un-advertorial", t: "Cât costă un advertorial în 2026" },
        { href: "/ce-este-un-advertorial", t: "Ce este un advertorial" },
        { href: "/publicare-comunicat-de-presa", t: "Publicare comunicat de presă online" },
        { href: "/advertoriale-ieftine", t: "Advertoriale ieftine" },
        { href: "/pachete-advertoriale", t: "Pachete advertoriale" },
        { href: "/advertoriale-seo", t: "Advertoriale SEO" },
        { href: "/reteaua-noastra", t: "Cele 50 de ziare din rețea" },
        { href: "/exemple", t: "Exemple de campanii publicate" },
      ]}
    />
  );
}
