import type { Metadata } from "next";
import { GhidPagina } from "@/components/seo/GhidPagina";

/** 13.12.2026 — „advertorial ce înseamnă" (41 afișări, poz. 10), „advertorial definiție", „dex", „advertorial sau editorial". */
const URL = "/ce-este-un-advertorial";
const TITLE = "Ce este un advertorial: definiție, exemple și diferența față de editorial";
const RASPUNS =
  "Un advertorial este un articol plătit de o firmă, scris în stilul unui articol de presă, care prezintă un produs, un serviciu sau un eveniment. Cuvântul vine din „advertisement” (reclamă) și „editorial”. Spre deosebire de un articol editorial, advertorialul este comandat și plătit de cel prezentat.";

export const metadata: Metadata = {
  title: TITLE,
  description: RASPUNS.slice(0, 158),
  alternates: { canonical: URL },
  openGraph: { images: [{ url: "/ghid/ce-este-un-advertorial-cititor-ziar.webp", width: 800, height: 1200, alt: "Bărbat care citește un ziar la masă: ce este un advertorial și cum arată în presă" }] },
};

export default function Page() {
  return (
    <GhidPagina
      url={URL}
      eticheta="Definiție"
      h1="Ce este un advertorial?"
      raspuns={RASPUNS}
      actualizat="2026-12-13"
      imagine={{ src: "/ghid/ce-este-un-advertorial-cititor-ziar.webp", alt: "Bărbat care citește un ziar la masă: ce este un advertorial și cum arată în presă", w: 800, h: 1200 }}
      sectiuni={[
        {
          h2: "Advertorial sau editorial: diferențe",
          tabel: {
            cap: ["", "Advertorial", "Articol editorial"],
            randuri: [
              ["Cine îl plătește", "Firma prezentată", "Publicația"],
              ["Cine alege subiectul", "Firma", "Redacția"],
              ["Scopul", "Prezentarea unei firme, unui produs sau eveniment", "Informarea cititorului"],
              ["Linkuri spre site-ul firmei", "Da, de obicei", "Rar"],
            ],
          },
        },
        {
          h2: "Advertorial sau comunicat de presă",
          p: [
            "Un comunicat de presă este o informare trimisă de o firmă sau instituție, pe care publicațiile o pot prelua sau nu. Un advertorial este publicat sigur, pentru că este plătit, iar firma decide textul, pozele și linkurile.",
          ],
        },
        {
          h2: "Exemple de advertoriale",
          lista: [
            "Deschiderea unui magazin sau a unui cabinet nou, cu adresa și programul.",
            "Lansarea unui produs, cu ce aduce nou și unde se cumpără.",
            "Un eveniment: concert, târg, conferință, cu data, locul și biletele.",
            "Finalizarea unui proiect cu fonduri europene (obligație de publicitate).",
          ],
        },
        {
          h2: "La ce folosește un advertorial",
          lista: [
            "Te fac cunoscut în orașul sau județul tău, prin ziarul local.",
            "Aduc linkuri din site-uri de știri spre site-ul tău.",
            "Cresc încrederea: clientul te găsește în presă când te caută pe Google.",
          ],
        },
      ]}
      faq={[
        { q: "Ce înseamnă advertorial?", a: "Advertorial înseamnă un articol publicitar: un text plătit de o firmă, publicat într-o publicație în formatul unui articol, care prezintă firma, un produs sau un eveniment." },
        { q: "Advertorialul trebuie marcat ca publicitate?", a: "Legislația românească privind publicitatea cere ca materialele publicitare să poată fi recunoscute ca atare. Responsabilitatea marcării aparține publicației și clientului." },
        { q: "Cât costă un advertorial?", a: "La MediaExpres: 200 lei într-un ziar local, 500 lei în 50 de ziare online, 400 lei pe lună cu abonament." },
        { q: "Cine scrie advertorialul?", a: "Clientul poate trimite textul lui sau îl putem scrie noi, fără cost suplimentar, pe baza site-ului firmei. Clientul îl verifică înainte de publicare." },
      ]}
      inrudite={[
        { href: "/advertoriale", t: "Advertoriale în ziare online: prețuri" },
        { href: "/cat-costa-un-advertorial", t: "Cât costă un advertorial în 2026" },
        { href: "/publicare-comunicat-de-presa", t: "Publicare comunicat de presă online" },
        { href: "/generator-comunicat", t: "Generator gratuit de comunicat de presă" },
      ]}
    />
  );
}
