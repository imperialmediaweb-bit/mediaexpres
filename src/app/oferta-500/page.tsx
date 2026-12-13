import type { Metadata } from "next";
import { TraficRetea, getTrafic } from "@/components/TraficRetea";
import Link from "next/link";
import { ClientiStrip } from "@/components/ClientiStrip";
import { DovadaRaport } from "@/components/DovadaRaport";
import { CampaniiRecente, UltimaCampanie } from "@/components/CampaniiRecente";
import { VideoTutorial } from "@/components/VideoTutorial";
import { StareRetea } from "@/components/StareRetea";
import {
  Newspaper,
  Globe,
  Facebook,
  FileText,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Star,
  Award,
  CreditCard,
  Layers,
  Link as LinkIcon,
  Image as ImageIcon,
  Megaphone,
  XCircle,
  Users,
  Check,
  ChevronDown,
} from "lucide-react";
import { PromoOffer } from "./PromoOffer";
import { UrmarireOferta } from "@/components/analytics/UrmarireOferta";
import { InvitatieWhatsApp } from "@/components/analytics/InvitatieWhatsApp";
import { ButonComanda } from "@/components/comanda/comanda-promo";
import { nr } from "@/data/cifre";
import { firmeCareAuPublicat, PRAG_FIRME } from "@/lib/cifre-clienti";
import { ultimaComanda, textUltimaComanda } from "@/lib/ultima-comanda";

// Termenul rulant al ofertei — null dupa 31 decembrie (atunci nu se mai afiseaza).
// 11.10.2026: termenul se citeste la fiecare randare, nu o data la pornirea
// serverului. Calculat aici sus, ramanea blocat pe data din ziua deploy-ului
// (pe 11 octombrie pagina inca scria „valabila pana pe 10 octombrie").
import { NewspaperDirectory } from "@/components/NewspaperDirectory";
import { scoruriRetea } from "@/lib/autoritate-retea";
import { ClientTestimonials } from "@/components/ClientTestimonials";
import { OfferChatBubble } from "@/components/OfferChatBubble";
import { DateFirma } from "@/components/DateFirma";

/*
  06.09.2026 — pagina vindea DOUA produse deodata.
  Jumatate vindea SEO (Domain Authority, „50 de recomandari pentru Google",
  linkuri care transmit autoritate), jumatate vindea aparitii in presa.
  Cele doua se bateau cap in cap la citit, iar promisiunea de SEO era cea
  care ne expunea: un link conteaza doar daca pagina de pe care vine e
  indexata, si asta o decide Google. Vandut ca „linkuri care iti cresc
  autoritatea", clientul verifica peste doua luni, nu vede nimic
  schimbat, si cere inapoi mai mult decat am castigat.

  (Nota, 06.09 dupa-amiaza: la un moment dat reteaua a marcat linkurile ca
  fiind continut platit, apoi a scos marcajul. Acum sunt obisnuite, fara
  atribute care le anuleaza — asta e ce scrie si pe pagina.)

  Un singur produs, de aici incolo: APARITII IN PRESA. 50 de publicatii,
  500 de lei, raman permanent, primesti lista cu toate linkurile. Pentru
  firme care trebuie sa arate cuiva ca s-a scris despre ele — dosare de
  finantare, licitatii, banci, parteneri, „Presa despre noi".

  Cifrele au data si sursa langa ele: o cifra adevarata azi devine afirmatie
  falsa peste trei luni, iar pagina ramane online.
*/

export const metadata: Metadata = {
  title: "Advertorial în 50 de ziare — 500 lei",
  description:
    "Advertorial sau comunicat de presă publicat în 50 de ziare românești pentru 500 lei — publicitate în presa locală și națională. Rămâne permanent și primești lista cu toate cele 50 de linkuri, de pus pe site la „Apariții în presă”.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/oferta-500" },
};

// Pagina se regenereaza din ora in ora ca mentiunea termenului limita sa
// dispara singura dupa expirare, fara redeploy.
export const revalidate = 600;

const INCLUDED = [
  {
    icon: Newspaper,
    title: "50 de publicații, dintr-o singură comandă",
    description:
      "41 de ziare locale, câte unul pentru fiecare județ, plus 9 publicații naționale. Un singur articol, trimis o singură dată.",
  },
  {
    icon: Award,
    title: "Rămâne permanent",
    description:
      "Nu expiră ca o reclamă plătită. Peste doi ani articolul e la aceeași adresă și linkurile funcționează la fel. Nu se șterge și nu plătești nimic în plus.",
  },
  {
    icon: Layers,
    title: "Text diferit pe fiecare ziar",
    description:
      "Nu 50 de copii și nici 10 cuvinte schimbate: fiecare publicație primește articolul rescris complet, cu alt titlu, cu același mesaj și aceleași date de contact. Deschide două linkuri din raport și vezi diferența.",
  },
  {
    // 06.09.2026, dupa-amiaza — reteaua a scos marcajul de continut platit:
    // linkurile sunt acum obisnuite, fara atribute care le anuleaza. Se poate
    // spune, si e verificabil in codul paginii. Ce ramane interzis e
    // PROMISIUNEA de rezultat: un link conteaza doar daca pagina de pe care
    // vine e indexata, iar asta o decide Google. Cine garanteaza pozitii
    // ajunge sa dea banii inapoi peste doua luni, cu vorba proasta pe deasupra.
    icon: LinkIcon,
    title: "50 de linkuri către site-ul tău",
    description:
      "Din fiecare articol, câte până la 3 linkuri către adresele tale, cu textul ales de tine. Permanente, normale (dofollow); marcate rel=\"sponsored\" doar dacă ceri.",
  },
  {
    icon: FileText,
    title: "Lista cu toate linkurile",
    description:
      "Primești pe email toate cele 50 de adrese, în PDF și Excel. Le pui pe site la „Apariții în presă” sau le trimiți partenerilor și clienților tăi.",
  },
  {
    icon: Facebook,
    title: "Distribuire pe paginile de Facebook",
    description:
      "Publicațiile își postează articolul pe paginile lor de Facebook, fără cost suplimentar. Poți refuza distribuirea la comandă, dacă vrei doar publicarea pe site.",
  },
  {
    // 06.09.2026 — inclus in pret, fara cifra de cost pe pagina: postarea
    // ziarului cu articolul primeste reclama platita 3 zile, pe ziarul ales
    // de client din lista (local, catre orasul lui, sau national). Raspunde
    // la „nu aduce vizitatori" fara sa promita cifre — si creste, in
    // trecere, pagina ziarului. Nu promitem afisari sau clickuri.
    icon: Megaphone,
    title: "Promovat 3 zile pe Facebook, prin reclamă",
    description:
      "Pe lângă postarea de pe pagina ziarului, articolul primește și reclamă plătită timp de 3 zile — pe ziarul pe care îl alegi tu din listă: local, către orașul tău, sau național. Inclus în preț.",
  },
  {
    // 03.12.2026 (owner) — bannerul clientului pe toate ziarele, 7 zile, cu contor (rețea: bannere-clienti.ts)
    icon: Megaphone,
    title: "Bannerul tău pe toate cele 50 de ziare, 7 zile",
    description:
      "Facem un banner din articolul tău (titlul, poza, linkul spre site) și îl afișăm 7 zile pe paginile de știri ale tuturor celor 50 de ziare: sus sub meniu, lângă articol, în text și sub articol, prin rotație cu ceilalți clienți. În raport vezi câte afișări și câte clicuri a avut. Inclus în preț.",
  },
  {
    icon: ImageIcon,
    title: "Până la 5 poze",
    description:
      "Trimiți până la 5 imagini, dintre care una devine imaginea principală a articolului. Dacă nu ai, publicăm fără.",
  },
  {
    icon: Clock,
    title: "În 12 ore lucrătoare — sau în ritmul ales de tine",
    description:
      "Implicit, de la confirmarea plății până la linkurile live trec maximum 12 ore lucrătoare. Dacă e pentru SEO și linkuri, alegi la comandă să apară întins pe 3 zile sau pe 2 săptămâni, ca plasările să arate ca un flux normal de presă.",
  },
  {
    // 06.09.2026 — argumentul cerut de proprietar: publicarea nu e o descarcare
    // automata, ci intra pe rand, ca orice stire preluata de o redactie.
    icon: Globe,
    title: "Publicare eșalonată, nu toate deodată",
    description:
      "Articolele intră pe rând, pe parcursul zilei, nu toate în aceeași secundă — cum apare orice știre, una după alta.",
  },
];

// La ce foloseste, in cuvintele clientului. Pana acum pagina spunea ce
// primeste, nu la ce ii trebuie — iar omul care avea nevoie de dovada
// pentru un dosar de finantare nu se recunostea nicaieri.
// Lista scurta din reclama. Creativul simplificat a scos-o de pe imagine —
// acolo aglomera mesajul pe telefon — dar oamenii o citesc: e felul in care
// omul isi recunoaste propria situatie intr-o enumerare. Locul ei e aici,
// unde are spatiu, imediat sub explicatiile lungi.
const RECOMANDAT_PENTRU = [
  "Comunicate de presă",
  "Campanii de PR",
  "Apariții în presă",
  "Promovarea firmei sau brandului",
  "Lansări de produse și servicii",
  "Evenimente și proiecte",
  "Creșterea notorietății",
  "SEO și linkuri (ritm întins, ancore variate)",
];

const USES = [
  {
    title: "Dosare de finanțare și licitații",
    text: "Unde se cere „apariții în presă”, ai 50 — fiecare cu link către articol.",
  },
  {
    title: "Pagina „Presa despre noi”",
    text: "50 de apariții de pus pe site-ul tău. Cântărește altfel decât ce scrii singur despre tine.",
  },
  {
    title: "Credibilitate în fața băncilor și partenerilor",
    text: "Când cineva îți caută firma înainte să semneze, găsește articole în publicații, nu doar site-ul tău.",
  },
  {
    title: "Lansări, deschideri, aniversări, comunicate",
    text: "Un anunț care rămâne consemnat undeva, nu doar o postare care coboară în feed.",
  },
];

const CONDITIONS = [
  {
    title: "Articol permanent pe site",
    detail:
      "Odată publicat, articolul rămâne online. Nu se șterge după o perioadă și nu expiră.",
  },
  {
    title: "12 ore pe prima pagină",
    detail:
      "Articolul stă 12 ore pe pagina principală a fiecărei publicații, apoi trece în secțiunea lui permanentă, la aceeași adresă.",
  },
  {
    title: "5 poze incluse",
    detail:
      "Trimiți până la 5 imagini, dintre care una o alegi ca imagine reprezentativă a articolului.",
  },
  {
    title: "Distribuire pe Facebook — inclusă, o poți refuza",
    detail:
      "Articolul se distribuie pe paginile de Facebook ale publicațiilor, fără cost suplimentar. Dacă preferi doar publicarea pe site, debifezi la comandă.",
  },
  {
    // 01.12.2026 (owner) — fara formulari care sugereaza ascunderea
    // caracterului platit. 02.12.2026 (owner): linkurile sunt implicit normale (dofollow).
    title: "Articol în ziar, nu banner",
    detail:
      "Apare în publicație ca articol, între știrile zilei, și rămâne online permanent. Linkurile către tine sunt normale (dofollow); dacă vrei, le marcăm rel=\"sponsored\", cum recomandă Google pentru articolele plătite.",
  },
  {
    title: "Dacă nu publicăm la timp, primești banii înapoi",
    detail:
      "Nu publicăm în 12 ore lucrătoare de la încasare și de la primirea materialelor? Returnăm integral. Riscul e al nostru.",
  },
];

// Intrebarile se construiesc cu cifrele LIVE ale retelei (vezi lib/cifre-live.ts),
// de aceea sunt o functie, nu o constanta.
function buildFaq(articole30z: number | null) {
  return [
  {
    q: "De ce doar 500 de lei?",
    a: "Este oferta noastră de intrare, pentru clienți noi care nu au lucrat încă cu noi: 10 lei pe ziar, pentru toate cele 50. Vrem să testezi rețeaua la risc mic — dacă îți place rezultatul, rămâi.",
  },
  {
    q: "Cum plătesc și primesc factură?",
    a: "Cum îți e mai ușor: cu cardul, prin Stripe, sau prin ordin de plată. În ambele cazuri primești factura fiscală pe email după comandă — la OP, contabilitatea ta plătește pe baza ei. Nu trebuie să fi plătit ca să comanzi. 500 lei este prețul final: firma nu e plătitoare de TVA, deci nu se adaugă nimic peste.",
  },
  {
    q: "E același articol copiat pe toate ziarele?",
    a: "Nu e copiat și nu schimbăm doar câteva cuvinte. Fiecare ziar primește articolul rescris complet: alt titlu, altă introducere, altă formulare și altă ordine a paragrafelor, altă adresă. Rămân neschimbate doar lucrurile care trebuie să rămână: mesajul, numele, cifrele, prețurile, citatele, datele de contact și linkurile către site-ul tău. Deschide două linkuri din raport și compari. Dacă vrei textul tău identic peste tot (comunicat oficial, text aprobat juridic), spui la comandă și îl publicăm neschimbat.",
  },
  {
    // 17.09.2026 — un prospect a ridicat obiectia „e facut cu AI". Pana acum
    // pagina nu spunea nimic despre asta, deci intrebarea ramanea in capul
    // omului si iesea abia pe WhatsApp, sau deloc: pleca si nu mai intreba.
    // Raspundem cinstit, fara sa ne scuzam si fara sa conducem cu AI-ul:
    // nu apare in titluri sau in textul de vanzare, doar aici, unde e cautat.
    // Numele modelelor NU se scriu nicaieri — clientul cumpara aparitii in
    // presa, nu tehnologie, iar „modele de top" muta discutia exact unde nu
    // ne convine.
    q: "Articolele sunt scrise cu AI?",
    a: "Rescrierea se face cu ajutorul AI, sub coordonare umană — de aceea fiecare ziar primește altă variantă, nu aceeași copiată de 50 de ori. Google nu penalizează un text pentru că a fost scris cu AI; spune explicit că nu contează cum a fost făcut, ci ce este. Ce sancționează sunt paginile produse în masă doar ca să prindă poziții în căutări, indiferent dacă le-a scris un om sau o mașină. Publicațiile noastre nu sunt așa: fiecare publică zilnic știri locale proprii, primim poze, filmări și ponturi de la cititori, iar articolele plătite sunt sub 2% din tot ce apare. Și, ca să fie clar: nu promitem poziții în Google. Promitem plasări reale, pe care le verificați una câte una în raport.",
  },
  {
    q: "Sunt ziare tipărite sau site-uri online?",
    a: "Online — 50 de site-uri de știri, câte unul pentru fiecare județ, plus cele naționale. Avantajul față de tipărit: un articol din ziarul de hârtie se citește o zi și dispare, pe când al tău rămâne online permanent, la aceeași adresă, și poate fi arătat oricând.",
  },
  {
    q: "Sunt ziare reale sau site-uri fantomă?",
    a: `Fiecare publică zilnic articole despre județul lui${articole30z ? ` — ${nr(articole30z)} de articole în ultimele 30 de zile, în toată rețeaua` : ""} — și le postează pe pagina lui de Facebook. O fermă de linkuri nu are așa ceva. Cel mai simplu e să verifici singur: lista completă e mai sus, deschide orice ziar, citește ce a apărut azi și intră și pe pagina lui de Facebook.`,
  },

  {
    q: "Îmi aduce vizitatori pe site?",
    a: "Puțini, și îți spunem asta dinainte. Un advertorial nu aduce trafic — nici la noi, nici la o publicație națională de 4.500 de lei. Aduce prezență: apari, rămâi, poți arăta. Ce facem în plus: promovăm postarea cu articolul tău 3 zile, prin reclamă pe Facebook, pe ziarul ales de tine — în orașul tău sau național. Nici așa nu promitem cifre. Dacă ce cauți sunt strict vizitatori pe site-ul tău, ai nevoie de o campanie de reclamă, nu de asta.",
  },
  {
    // 06.09.2026 — proprietarul, corect: „dar linkul chiar exista, si chiar e de
    // pe un domeniu cu DA 37". Asa e. Fals ar fi doar sa-l vindem ca instrument
    // de crestere in clasament. Raspunsul spune si ce primesti, si ce nu face —
    // si intoarce marcajul in avantaj, fiindca il poti verifica singur.
    q: "Primesc linkuri către site? Mă ajută la SEO?",
    a: "Primești 50 de linkuri către site-ul tău, de pe 50 de publicații de presă diferite, permanente și normale (dofollow). Dacă vrei, le marcăm rel=\"sponsored\", cum recomandă Google pentru articolele plătite — bifezi în formularul de comandă. Câștigul principal e prezența: numele firmei tale apare în presa locală și națională, cu linkuri pe care le poți arăta clienților și partenerilor, la „Apariții în presă”. Textul linkului variază de la un ziar la altul, iar articolele pot apărea întinse în timp, nu toate în aceeași zi. Ce nu-ți promitem sunt poziții în Google: un link contează doar dacă pagina de pe care vine e indexată, iar asta o decide Google, nu noi. Cine îți garantează creșterea poziției nu spune adevărul.",
  },
  {
    // 24.11.2026 — clientii atenti la politicile Google cer rel="sponsored";
    // bifa e in formularul de comanda si ajunge pe comanda din retea.
    q: "Pot cere linkuri marcate „sponsored”?",
    a: "Da. Implicit linkurile sunt normale (dofollow). Dacă bifați în formularul de comandă căsuța „Linkuri marcate rel=\"sponsored\"”, toate linkurile către site-ul dvs., pe toate cele 50 de ziare, primesc eticheta, cum recomandă Google pentru articolele plătite. Linkul aduce vizitatori la fel.",
  },
  {
    // 12.09.2026 — ritmul la alegere: clientul de SEO vrea intins, cel cu
    // eveniment vrea azi. Alegerea e in formularul de comanda.
    q: "Pot alege în cât timp apar articolele?",
    a: "Da, la comandă. Rapid, în 12 ore lucrătoare, pentru comunicate, evenimente și lansări. Întins pe 3 zile, pentru prezență în presă, aparițiile venind pe rând, ca știrile. Sau întins pe 2 săptămâni, dacă e pentru SEO și linkuri. Prețul e același. Detalii pe pagina „Ritmul de publicare” de pe site.",
  },

  {
    q: "Articolele se trimit la indexare în Google?",
    a: "Da. La publicare, fiecare articol se trimite automat la indexare prin serviciul oficial Google și prin IndexNow (Bing, Yandex); cele eșalonate se trimit exact când apar. Unele se indexează imediat, în aceeași zi, altele după câteva zile. Pe cele care nu intră în 24 de ore le trimitem și prin servicii de indexare dedicate, iar 14 zile verificăm zilnic ce a intrat în Google. Cum și când indexează decide motorul de căutare, nu noi — de aceea nu promitem poziții.",
  },
  {
    // 01.12.2026 — intrebari reale de la clienti pe WhatsApp (cumparatori de SEO).
    q: "Toate site-urile sunt pe același IP?",
    a: "Nu. Fiecare ziar are domeniul lui și IP-uri publice diferite, prin Cloudflare — de exemplu Botoșani Expres, Iași Expres și Cluj Expres au fiecare alte adrese. Rețeaua are o platformă comună de publicare, și nu ascundem asta: suntem o rețea de 50 de ziare, 41 locale și 9 naționale.",
  },
  {
    q: "Ziarele folosesc aceeași temă sau WordPress?",
    a: "Nu. Ziarele nu sunt pe WordPress și nu folosesc teme: fiecare are design unic, făcut de noi — altă siglă, alte culori, altă așezare a paginii și altă pagină de articol. Puteți compara singur iasiexpres.ro, suceavaexpres.ro, aradexpres.ro și acunews.ro.",
  },
  {
    q: "De ce costă dublu pentru cazino și pariuri?",
    a: "Conținutul din zona iGaming are cerințe suplimentare de conformitate (ONJN, mențiuni despre joc responsabil) și un risc editorial mai mare pentru publicații. De aceea tariful este 1.000 lei în loc de 500. Bifezi declarația la comandă. Dacă un articol de cazino este trimis nedeclarat, publicarea se oprește și suma nu se rambursează.",
  },
  {
    // 01.11.2026 — tariful pentru continut politic, stabilit de proprietar.
    q: "Publicați și conținut politic?",
    a: "Da, comunicate și articole ale partidelor sau ale politicienilor, în afara campaniei electorale: 1.000 lei pe toate cele 50 de ziare sau 400 lei pe un singur ziar ales din listă. Acceptăm prezentări ale activității și proiectelor, fără atacuri la adversari, iar articolul e marcat ca publicitate. Promovarea plătită pe Facebook nu e inclusă, pentru că Facebook nu permite reclame cu conținut politic. Pentru conținut politic ne scrii înainte de comandă; în campania electorală tariful se stabilește separat.",
  },
  {
    q: "Ce fel de conținut acceptați?",
    a: "Conținut comercial legal: lansări de produs, comunicate, advertoriale, articole de brand. Nu publicăm articole despre cauzele sau tratarea bolilor — inclusiv cancer sau afecțiuni grave — nici produse sau terapii prezentate ca alternativă la tratamentul medical, și nici atacuri la persoană. La comandă bifezi o declarație că articolul nu intră în aceste categorii: dacă declarația se dovedește falsă, comanda se anulează, articolul se retrage și suma nu se restituie. Dacă noi refuzăm dintr-un alt motiv, returnăm integral în 3 zile lucrătoare.",
  },
  {
    q: "Pot să-mi scriu eu articolul?",
    a: "Da, iar asta e varianta recomandată. Trimiți textul tău, până la 5 poze și până la 3 linkuri. Dacă preferi, îl redactăm noi pe baza temei tale, fără cost suplimentar — îl citești și îl poți modifica înainte de publicare.",
  },
  {
    q: "Ce se întâmplă dacă articolul nu poate fi publicat?",
    a: "Dacă îl refuzăm noi la verificare, din alt motiv decât o declarație falsă, primești banii înapoi integral în 3 zile lucrătoare. Dacă un articol deja publicat trebuie retras la cererea unei autorități sau a unei persoane vizate, îl retragem și îți spunem de pe ce publicații.",
  },
  {
    q: "Articolele rămân online permanent?",
    a: "Da. Nu se șterg după o perioadă, nu expiră și nu plătești nimic ca să rămână. Linkurile din raport funcționează și peste ani.",
  },
  ];
}

/** Urmăritorii și vizualizările paginilor de Facebook ale ziarelor (cronul cifre-retea, zilnic). */
async function fbZiare(): Promise<{ urmaritori: number; pagini: number; reach: number | null; la: string } | null> {
  try {
    const r = await fetch(`${process.env.RETEA_URL || "https://botosaniexpres.ro"}/api/public/cifre`, { next: { revalidate: 3600 } });
    const d = (await r.json()) as { pagini?: number; urmaritori?: number; reach_30z?: number | null; actualizat_la?: string };
    // Doar după ce rețeaua numără numai paginile ziarelor (≤ 55 de pagini).
    if (!d.pagini || d.pagini > 55 || !d.urmaritori) return null;
    // 13.12.2026 — rețeaua a numărat 218.000 pe 52 de pagini, dar paginile ziarelor
    // au ~60.000 (verificat în Facebook). Peste 100.000 = numărare greșită: rămâne cifra fixă.
    if (d.urmaritori > 100000) return null;
    return {
      urmaritori: d.urmaritori,
      pagini: d.pagini,
      reach: d.reach_30z && d.reach_30z > 0 ? d.reach_30z : null,
      la: d.actualizat_la ? new Date(d.actualizat_la).toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" }) : "",
    };
  } catch {
    return null;
  }
}

export default async function Oferta500Page() {
  // Cifrele retelei, citite din platforma de publicare (o data pe ora);
  // daca nu raspunde, cele din data/cifre.ts, cu data lor.
  const trafic = await getTrafic();
  // 13.12.2026 (owner: „doar Rețeaua Expres, actualizat zilnic"): urmăritorii și vizualizările
  // paginilor de Facebook ale ziarelor, din cronul cifre-retea. Cât timp rețeaua încă numără și
  // alte pagini (> 55), rămâne cifra numărată de mână.
  const fbLive = await fbZiare();
  const firme = await firmeCareAuPublicat();
  // 18.11.2026 — „Ultima comandă: azi la …", din comenzi și facturi reale.
  const ultima = process.env.NEXT_PHASE === "phase-production-build" ? null : await ultimaComanda();
  const FAQ = buildFaq(trafic?.articole_30z || null);
  // DA pe fiecare domeniu (Moz, citit de noi); fara baza, lista ramane fara scoruri.
  const autoritateRetea = await scoruriRetea();
  return (
    <div className="bg-white">
      <UrmarireOferta />
      <InvitatieWhatsApp />
      {/* Hero — id-ul e tinta barei fixe de pe mobil ("Comanda acum") */}
      <section id="oferta" className="bg-brand-navy text-white">
        <div className="container py-8 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-gold/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-gold">
              <Star className="h-3 w-3 fill-current" />
              Ofertă de intrare pentru clienți noi
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-tight md:text-6xl">
              Firma ta, în{" "}
              <span className="text-brand-gold">50 de ziare</span>. 500 de lei.
            </h1>
            {/*
              Titlul vechi („Articolul tau in 50 de ziare") spunea CE, nu LA CE
              FOLOSESTE. Omul care are nevoie de dovada pentru un dosar de
              finantare nu se recunostea nicaieri pe pagina.
            */}
            {/*
              06.09.2026 (proprietarul: „asta suna a teapa") — scria „de trimis
              la dosar, la banca, oriunde ai nevoie sa dovedesti". Cuvantul
              „dovedesti" pune clientul in postura de suspect, iar „la dosar"
              langa „la banca" miroase a hartii de fatarnicie. In primele trei
              secunde, unde omul decide daca esti serios, e exact tonul gresit.
              Formularea lui, care spune acelasi lucru ca beneficiu: „le poti
              pune pe site, la «Aparitii in presa»". Utilitatile de dosar si
              licitatie raman mai jos, in „La ce foloseste", unde au context.
            */}
            {/* 01.12.2026 (owner: primul ecran clar) — pe telefon, varianta scurta,
                ca pretul si butonul sa intre pe primul ecran. */}
            <p className="mt-4 text-base text-white/85 sm:hidden">
              Advertorial sau comunicat de presă în 50 de ziare locale și naționale, în
              12 ore lucrătoare. Rămâne online permanent.
            </p>
            <p className="mt-6 hidden text-lg text-white/85 sm:block md:text-xl">
              {/*
                29.09.2026 — „advertorial" / „comunicat de presa" / „publicitate"
                sunt exact cuvintele cumparate pe Google; pagina trebuie sa le
                contina sus, altfel Google da scor de calitate mic anuntului.
              */}
              Advertorial sau comunicat de presă — publicitate în presa locală și națională,
              publicată în maximum 12 ore lucrătoare, sau în ritmul ales de tine.
              Rămâne permanent. Primești lista cu toate cele 50 de linkuri — le
              poți pune pe site, la „Apariții în presă”.
            </p>
            {/* 01.12.2026 — aceeasi sursa si aceeasi data ca blocul „Rețeaua în cifre". */}
            {trafic && (
              <p className="mt-5 text-sm text-white/80">
                <span className="font-bold text-brand-gold">
                  {(Math.floor(trafic.ultimele30.vizitatori / 1000) * 1000).toLocaleString("ro-RO")}+ cititori
                </span>{" "}
                în ultimele 30 de zile în rețea · Google Analytics, actualizat la{" "}
                {new Date(trafic.actualizat_la).toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest" })}
              </p>
            )}
            {/* 13.12.2026 — doar paginile de Facebook ale ziarelor Rețelei Expres. */}
            <p className="mt-2 text-sm text-white/80">
              <span className="font-bold text-brand-gold">
                {fbLive ? `${(Math.floor(fbLive.urmaritori / 1000) * 1000).toLocaleString("ro-RO")}+` : "60.000+"} urmăritori reali
              </span>{" "}
              pe {fbLive ? fbLive.pagini : 47} de pagini de Facebook ale ziarelor
              {fbLive?.reach ? (
                <>
                  {" · "}
                  <span className="font-bold text-brand-gold">
                    {(Math.floor(fbLive.reach / 100000) * 100000).toLocaleString("ro-RO")}+ vizualizări
                  </span>{" "}
                  în ultimele 28 de zile
                </>
              ) : null}
              {" · "}actualizat la {fbLive ? fbLive.la : "13.12.2026"}
            </p>
            {/* 13.12.2026 (owner: „mai scrie și raport în timp real cu linkurile, afișările") */}
            <p className="mt-2 text-sm text-white/80">
              <span className="font-bold text-brand-gold">Raport în timp real</span> cu linkul fiecărui articol publicat,
              postările de Facebook și afișările și clicurile celor 4 bannere.{" "}
              <a href="/raport/-_8BkF1L410hb2oFATe9uA4n06SppLAz" target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline underline-offset-4 hover:text-brand-gold">
                Vezi un exemplu
              </a>
            </p>

            {/* 13.12.2026 (owner: „să cumpere ușor, dar să citească și info"): butonul de
                comandă primul, apoi cei 3 pași; lista de ziare rămâne ca link sub el. */}
            <div className="mx-auto mt-6 max-w-md">
              {/* Deschide direct comanda (un buton care doar derula pagina a fost
                  luat drept „buton mort", 13.09.2026). */}
              <ButonComanda className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-red px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:opacity-90 disabled:opacity-60" />
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/75">
                Nu publicăm în 12 ore lucrătoare? Îți dăm toți banii înapoi. Primești factură.
              </p>
              <a href="#lista-ziare" className="mt-2 block text-sm font-semibold text-white/75 underline-offset-4 hover:text-white hover:underline">
                Vezi cele 50 de ziare, înainte să comanzi
              </a>
            </div>

            <ol className="mx-auto mt-6 grid max-w-2xl gap-3 text-left sm:grid-cols-3">
              {[
                ["1", "Plătești", "card sau transfer bancar, cu factură"],
                ["2", "Trimiți articolul", "sau îl scriem noi, din site-ul tău, fără cost"],
                ["3", "Apare în 50 de ziare", "în maximum 12 ore lucrătoare, cu raport"],
              ].map(([n, t, d]) => (
                <li key={n} className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/5 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-gold text-sm font-bold text-brand-navy">{n}</span>
                  <span className="text-sm text-white/85">
                    <strong className="block text-white">{t}</strong>
                    {d}
                  </span>
                </li>
              ))}
            </ol>

            <div id="comanda-acum" className="mt-6 scroll-mt-20 sm:mt-10">
              <PromoOffer />
            </div>
            {ultima && (
              <p className="mt-4 inline-flex items-center gap-2 text-sm text-white/80">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
                Ultima comandă: <strong className="text-white">{textUltimaComanda(ultima)}</strong>
              </p>
            )}
            <p className="mt-4 text-sm text-white/60">
              Card sau ordin de plată • factură fiscală • 500 lei, preț final
            </p>
          </div>
        </div>
      </section>

      {/*
        Cele patru cifre de sus sunt lucruri pe care le PRIMESTE clientul.
        „~600 de articole pe zi in retea" statea aici si a fost scoasa
        (06.09.2026, proprietarul: „nu cred ca e relevanta asta") — are
        dreptate: cate articole publica reteaua nu-i spune cumparatorului
        nimic despre ce ia el pe 500 de lei. Cifra ramane mai jos, in
        sectiunea „Sunt ziare adevarate", unde chiar are treaba: acolo
        raspunde la „sunt site-uri fantoma?".
      */}
      <UltimaCampanie />
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="container py-12">
          <div className="grid gap-8 text-center md:grid-cols-4">
            <Stat value="50" label="publicații online" />
            <Stat value="permanent" label="cât rămâne articolul" />
            <Stat value="46" label="pagini de Facebook" />
            <Stat value="12 ore lucrătoare" label="până la publicare" />
          </div>
          {/* 18.10.2026 — numarate din comenzi, nu scrise de mana (lib/cifre-clienti.ts). */}
          {firme !== null && firme >= PRAG_FIRME && (
            <p className="mt-8 text-center text-base font-semibold text-brand-navy">
              <span className="text-brand-red">{firme}{firme % 100 >= 20 || firme % 100 === 0 ? " de" : ""} firme</span> și-au publicat deja articolul prin MediaExpres.
            </p>
          )}
        </div>
      </section>

      {/*
        Clientii, imediat sub cifre: cifrele spun ce primesti, logo-urile spun
        ca au mai cumparat si altii. Pentru omul care ezita la 500 de lei,
        al doilea conteaza mai mult decat primul.
      */}
      <ClientiStrip />
      <DovadaRaport />
      <CampaniiRecente />

      {/* Ce primesti */}
      <section className="section">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Ce include oferta</p>
            <h2 className="h2 mt-2">Tot ce primești pentru 500 de lei</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {INCLUDED.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <item.icon className="h-8 w-8 text-brand-red" />
                <h3 className="mt-4 font-serif text-lg font-bold text-brand-navy">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 03.12.2026 (owner) — cum arată bannerul clientului: capturi reale de pe un articol din rețea */}
      <section id="banner" className="scroll-mt-20 bg-brand-navy py-16 text-white md:py-24">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-gold px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-navy">
              Nou · inclus în preț
            </span>
            <h2 className="mt-5 font-serif text-3xl font-bold leading-tight md:text-5xl">
              Bannerul tău pe toate cele 50 de ziare
            </h2>
            <p className="mt-5 text-lg text-white/80">
              Din articolul tău facem un banner, cu titlul, poza și linkul spre site. Timp de 7 zile apare pe
              paginile de știri ale tuturor ziarelor, în 4 locuri pe fiecare articol, prin rotație cu ceilalți
              clienți. În raport vezi câte afișări și câte clicuri a avut.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-3 gap-3 text-center">
            {[
              ["50", "de ziare"],
              ["4", "locuri pe articol"],
              ["7", "zile"],
            ].map(([n, t]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-5">
                <p className="font-serif text-4xl font-bold text-brand-gold md:text-5xl">{n}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/70 md:text-sm">{t}</p>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-14 max-w-5xl">
            <figure className="overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/40 ring-1 ring-white/10">
              <img src="/oferta/banner-calculator-v1.webp" alt="Bannere ale clienților pe un articol: sus, sub meniu, și în coloana din dreapta" loading="lazy" className="w-full" />
              <figcaption className="flex flex-wrap gap-x-6 gap-y-1 px-5 py-4 text-sm text-slate-700">
                <span><b className="mr-1 inline-grid h-6 w-6 place-items-center rounded-full bg-brand-red text-xs text-white">1</b> Sus, sub meniul ziarului</span>
                <span><b className="mr-1 inline-grid h-6 w-6 place-items-center rounded-full bg-brand-red text-xs text-white">2</b> În coloana de lângă articol</span>
              </figcaption>
            </figure>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                ["/oferta/banner-sus-v1.webp", "1", "Sus", "imediat sub meniu, primul lucru văzut"],
                ["/oferta/banner-text-v1.webp", "3", "În text", "după al treilea paragraf al articolului"],
                ["/oferta/banner-jos-v1.webp", "4", "Sub articol", "mare, cu poza pe tot bannerul"],
              ].map(([src, nr, t, d]) => (
                <figure key={nr} className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                  <img src={src} alt={`Bannerul ${t.toLowerCase()}, pe telefon`} loading="lazy" className="w-full rounded-xl" />
                  <figcaption className="mt-3 flex items-start gap-2 text-sm text-white/80">
                    <b className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-red text-xs text-white">{nr}</b>
                    <span><strong className="text-white">{t}</strong>, {d}.</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-8 text-center text-xs text-white/50">
              Capturi reale de pe un articol din rețea, cu bannerele unor clienți. Nu promitem un număr fix de
              afișări: cifrele exacte le vezi în raport.
            </p>
          </div>
        </div>
      </section>


      {/*
        09.10.2026 — un prospect: „nu sunt unice, schimbati 10 cuvinte si e la
        fel peste tot". Raspunsul statea doar in FAQ, jos de tot. Aici, la
        vedere: ce se rescrie si ce ramane neschimbat — exact regulile din
        rescrierea retelei (advertorial-rewrite.ts), fara procente promise.
      */}
      <section id="articol-unic" className="section scroll-mt-20 pt-0">
        <div className="container">
          <div className="mx-auto max-w-4xl rounded-2xl border-2 border-brand-red/20 bg-white p-6 md:p-10">
            <div className="text-center">
              <p className="eyebrow">Articol unic pe fiecare ziar</p>
              <h2 className="h2 mt-2">Nu schimbăm 10 cuvinte. Rescriem tot articolul.</h2>
              <p className="mx-auto mt-3 max-w-2xl text-slate-600">
                Fiecare din cele 50 de ziare primește varianta lui, rescrisă de la titlu până la ultimul
                paragraf. Google vede 50 de articole diferite despre același subiect, nu același text
                copiat de 50 de ori.
              </p>
            </div>
            <details className="group mt-6">
              <summary className="mx-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50">
                Ce se rescrie și ce rămâne neschimbat
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-brand-navy">
                  <Layers className="h-5 w-5 text-brand-red" /> Se rescrie pe fiecare ziar
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                  {[
                    "Titlul: alt început, altă construcție, alte cuvinte",
                    "Introducerea, scrisă altfel",
                    "Formularea fiecărui paragraf",
                    "Ordinea paragrafelor și trecerile dintre ele",
                    "Adresa paginii (linkul articolului)",
                  ].map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-slate-50 p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-brand-navy">
                  <ShieldCheck className="h-5 w-5 text-brand-red" /> Rămâne exact ca la tine
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                  {[
                    "Mesajul și informațiile, fără nimic inventat",
                    "Numele firmei, produselor și persoanelor",
                    "Prețurile, cifrele și datele de contact",
                    "Citatele, cuvânt cu cuvânt",
                    "Linkurile către site-ul tău, cu același text",
                    "Pozele și clipurile",
                  ].map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            </details>
            <p className="mt-6 text-center text-sm text-slate-600">
              Verifici singur: deschide două linkuri din raport și compară-le. Ai nevoie de text identic
              peste tot (comunicat oficial, text aprobat juridic)? Spui la comandă și îl publicăm neschimbat.
            </p>
          </div>
        </div>
      </section>

      {/* La ce foloseste */}
      <section className="section bg-slate-50">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">La ce folosește</p>
            <h2 className="h2 mt-2">Pentru ce cumpără oamenii asta</h2>
          </div>
          <div className="mx-auto mt-10 grid max-w-4xl gap-4 md:grid-cols-2">
            {USES.map((u) => (
              <div
                key={u.title}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                <span>
                  <strong className="text-brand-navy">{u.title}</strong>
                  <span className="mt-1 block text-sm text-slate-600">{u.text}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-6 max-w-4xl rounded-2xl border-2 border-brand-red/20 bg-white p-6 md:p-8">
            <div className="flex items-center gap-3">
              <Users className="h-6 w-6 shrink-0 text-brand-red" />
              <h3 className="font-serif text-xl font-bold text-brand-navy">Recomandat pentru</h3>
            </div>
            <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {RECOMANDAT_PENTRU.map((r) => (
                <li key={r} className="flex items-start gap-2.5 text-slate-700">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/*
        Lista ziarelor, mutata SUS (06.09.2026): e dovada, iar dovada convinge
        inainte de pret. Statea dupa cinci sectiuni, adica dupa ce omul deja
        decisese. Aici raspunde direct acuzatiei de „retea fantoma" —
        deschide oricare si citeste ce a aparut azi.
      */}
      <section id="lista-ziare" className="section scroll-mt-20">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Verifică singur</p>
            <h2 className="h2 mt-2">Sunt ziare adevărate</h2>
            {/*
              06.09.2026 (proprietarul: „asta e o mare porcarie") — avea
              dreptate. Varianta veche se apara pe trei randuri: „indiferent
              daca are clienti sau nu", „oameni reali comenteaza si dau like",
              cifre ingramadite. Cine se apara atat suna a vinovat, iar fraza
              „indiferent daca are clienti" spune singura ca ne-a acuzat cineva.
              Aratam, nu argumentam: doua propozitii calme si invitatia de a
              verifica. Cifrele stau oricum in blocul de dedesubt, cu sursa.
            */}
            <p className="mt-4 text-slate-600">
              Fiecare ziar publică zilnic articole despre județul lui: primărie,
              școli, spital, sport, evenimente. Articolul tău apare între aceste
              știri, iar ziarul îl postează pe pagina lui de Facebook, ca pe
              oricare altul.
            </p>
            <p className="mt-3 font-semibold text-brand-navy">
              Nu trebuie să ne crezi pe cuvânt. Lista e mai jos — deschide orice
              ziar și citește ce a apărut azi.
            </p>
          </div>
          <div className="mt-10">
            <NewspaperDirectory autoritate={autoritateRetea} />
            <p className="mx-auto mt-4 max-w-3xl text-center text-xs text-slate-500">
              DA = Domain Authority, PA = Page Authority — scoruri Moz, preluate din Moz. Sunt fapte despre domenii, nu o promisiune de poziții în Google.
            </p>
          </div>

          {/* Live: cate ziare au publicat azi, cu ultimul articol pe fiecare. */}
          <StareRetea compact />

          {/* 06.11.2026 — traficul real al rețelei (GA4, până ieri), cu grafic și surse. */}
          <div className="mx-auto mt-12 max-w-4xl">
            <TraficRetea cuLink faraSeptembrie />
          </div>

          {/*
            Cifrele rețelei, cu data si sursa langa ele. Nu promit clientului
            nimic — arata doar ca ziarele sunt reale, nu goale. De improspatat
            impreuna cu eticheta de data, niciodata separat.
          */}
          {/*
            01.12.2026 (owner) — captura Meta din septembrie ramane doar ca EXEMPLU,
            marcata clar; cifrele actuale sunt toate in blocul de mai sus (o sursa,
            o data). Blocul vechi „Rețeaua, în cifre măsurate" (septembrie) a iesit.
          */}
          <div id="dovada-facebook" className="mx-auto mt-10 max-w-3xl scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
            <p className="text-center text-xs font-bold uppercase tracking-wider text-brand-red">
              Exemplu, septembrie 2026
            </p>
            <h3 className="mt-2 text-center font-serif text-xl font-bold text-brand-navy">
              Cum arată statisticile unei pagini de Facebook din rețea
            </h3>
            <figure className="mt-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/dovada/facebook-botosani-2026-09.jpg"
                alt="Exemplu din septembrie 2026: captură din Meta Business Suite, pagina Botoșani Expres, 16 august – 12 septembrie 2026"
                width={1188}
                height={391}
                loading="lazy"
                className="w-full rounded-xl border border-slate-200"
              />
              <figcaption className="mt-2 text-center text-xs text-slate-500">
                Exemplu: captură din Meta Business Suite, pagina Botoșani Expres, 16 august – 12 septembrie 2026. Nu sunt cifre actuale.
              </figcaption>
            </figure>
            <p className="mt-5 text-center text-sm text-slate-600">
              <strong className="text-brand-navy">50 de ziare, 46 de pagini de Facebook:</strong> nu fiecare
              ziar are pagina lui de Facebook, așa că articolul se distribuie pe toate cele 46 de pagini care
              există în rețea.
            </p>
          </div>

          {/* Omul tocmai a verificat ca ziarele sunt reale — momentul cu cea mai
              mare incredere din toata pagina. Fara buton aici, trebuia sa se
              intoarca singur sus. */}
          <div className="mt-10 text-center">
            <ButonComanda className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-red px-8 py-4 text-lg font-bold text-white shadow-xl shadow-brand-red/20 transition hover:bg-brand-red/90 disabled:opacity-60 sm:w-auto" />
            <p className="mt-3 text-sm text-slate-500">
              Publicare în 12 ore lucrătoare · text diferit pe fiecare ziar · factură fiscală
            </p>
          </div>
        </div>
      </section>

      {/*
        06.09.2026 — argumentul proprietarului, trait: a platit 4.500 de lei
        pentru un singur articol pe o publicatie nationala si „au venit cativa
        vizitori". Muta discutia de la „merita 500?" la „merita 4.500?" si e
        credibil tocmai fiindca e impotriva noastra.
      */}
      <section className="section bg-slate-50">
        <div className="container">
          <div className="mx-auto max-w-3xl rounded-2xl border-2 border-brand-red/20 bg-white p-8 md:p-12">
            <p className="eyebrow">De ce merită</p>
            <h2 className="mt-2 font-serif text-2xl font-bold text-brand-navy md:text-3xl">
              De ce 500 și nu 4.500
            </h2>
            <div className="mt-4 space-y-3 text-slate-600">
              <p>
                Am plătit odată 4.500 de lei pentru un singur articol pe o
                publicație națională mare. A venit o mână de oameni.
              </p>
              <p>
                Nu pentru că publicația e slabă — ci pentru că un advertorial nu
                aduce trafic, nicăieri. Nici la ei, nici la noi, nici la nimeni.{" "}
                <strong className="text-brand-navy">
                  Aduce prezență: apari, rămâi, poți arăta.
                </strong>{" "}
                Diferența e cât plătești pentru asta.
              </p>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left">
                    <th className="py-2 pr-4 font-semibold text-slate-500"></th>
                    <th className="py-2 pr-4 font-semibold text-slate-600">Un site național</th>
                    <th className="py-2 font-semibold text-brand-navy">Rețeaua Expres</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700">
                  {[
                    ["Preț", "3.000 – 5.000 lei", "500 lei"],
                    ["Publicații", "1", "50"],
                    ["Cât rămâne", "permanent", "permanent"],
                    ["Trafic adus", "puțin", "puțin"],
                  ].map(([k, a, b]) => (
                    <tr key={k} className="border-b border-slate-100 last:border-0">
                      <td className="py-2.5 pr-4 font-medium text-slate-500">{k}</td>
                      <td className="py-2.5 pr-4">{a}</td>
                      <td className="py-2.5 font-semibold text-brand-navy">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-6 text-slate-600">
              Îți spunem pe față: și noi, și ei livrăm același lucru. Doar că la
              noi apari în 50 de locuri, cu de nouă ori mai puțini bani.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Fără abonament, fără obligații ulterioare",
                "Fără costuri ascunse — 500 lei este prețul final, nu suntem plătitori de TVA",
                "Factură fiscală și contract de prestări servicii",
                "Text diferit pe fiecare ziar, nu 50 de copii",
              ].map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                  <span className="text-slate-700">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/*
        Sectiunea care vinde cel mai tare, tocmai fiindca nu vinde.
        Toti ceilalti promit Google. Cine spune pe fata ce NU livreaza e crezut
        si cand spune restul. Inlocuieste „Datele, pe fata" — aceeasi idee,
        fara cifrele de trafic care ridicau o indoiala in loc s-o stinga.
      */}
      <section id="detalii" className="section scroll-mt-20">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <p className="eyebrow">Fără surprize</p>
              <h2 className="h2 mt-2">Ce NU îți promitem</h2>
              <p className="mt-4 text-slate-600">
                Preferăm să știi dinainte ce cumperi, decât să afli după.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border-2 border-brand-red/20 bg-white p-6">
                <XCircle className="h-7 w-7 text-brand-red" />
                <h3 className="mt-3 font-serif text-lg font-bold text-brand-navy">
                  Nu-ți promitem prima pagină în Google
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Trimitem articolele la indexare în ziua publicării, dar când și
                  dacă apar în căutări decide Google. Cine îți garantează poziții
                  nu spune adevărul.
                </p>
              </div>
              <div className="rounded-2xl border-2 border-brand-red/20 bg-white p-6">
                <XCircle className="h-7 w-7 text-brand-red" />
                <h3 className="mt-3 font-serif text-lg font-bold text-brand-navy">
                  Nu-ți promitem mii de vizitatori
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Un articol de presă aduce notorietate, nu trafic — la fel și la
                  publicațiile care cer 4.500 de lei. Îl promovăm 3 zile pe
                  Facebook, pe ziarul ales de tine, dar nu promitem cifre. Dacă
                  ce cauți sunt vizitatori pe site-ul tău, ai nevoie de o
                  campanie de reclamă, și ți-o spunem din start.
                </p>
              </div>
              {/*
                Al treilea refuz, cel care conteaza juridic: ne obligam sa
                publicam, nu sa producem vanzari. Aceeasi formulare e in
                termeni, ca sa nu existe diferenta intre ce citeste omul aici
                si ce semneaza la comanda.
              */}
              <div className="rounded-2xl border-2 border-brand-red/20 bg-white p-6 md:col-span-2">
                <XCircle className="h-7 w-7 text-brand-red" />
                <h3 className="mt-3 font-serif text-lg font-bold text-brand-navy">
                  Nu-ți promitem clienți, vânzări sau cereri de ofertă
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Ne obligăm să publicăm articolul în cele 50 de publicații și
                  să-ți dăm lista cu toate linkurile — atât. Ce faci mai departe
                  cu aparițiile, cât de bun e textul și cât de căutat e ce vinzi
                  nu depind de noi. Nu promitem nici poziții în Google, nici
                  creșterea vreunui indicator SEO, nici un anumit număr de
                  afișări pe Facebook. Toate limitele sunt scrise pe larg în{" "}
                  <Link href="/legal/termeni" className="font-semibold text-brand-red hover:underline">
                    termeni și condiții
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-brand-navy p-6 text-center md:p-8">
              <p className="font-serif text-xl font-bold text-white">
                Ce îți promitem, în schimb:
              </p>
              <p className="mx-auto mt-2 max-w-lg text-sm text-white/75">
                50 de publicații, în maximum 12 ore lucrătoare. Rămân permanent.
                Primești lista cu toate linkurile. Dacă nu publicăm la timp,
                primești banii înapoi.
              </p>
              <ButonComanda className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-red px-8 py-4 text-lg font-bold text-white shadow-xl shadow-brand-red/20 transition hover:bg-brand-red/90 disabled:opacity-60 sm:w-auto" />
            </div>
          </div>
        </div>
      </section>

      {/* 01.12.2026 (owner) — „Cum funcționează" (3 pași) a ieșit: repeta
          „Cum comanzi" din hero. */}
      {/* Pentru cine vrea sa vada, nu sa citeasca: clipurile scurte, la cerere. */}
      <VideoTutorial />

      {/*
        Dovada sociala, dupa ce omul a vazut produsul si conditiile.
        06.09.2026 — ramane UN singur testimonial (proprietarul: „mai punem
        tot unul"). Un citat anonim in plus n-ar adauga nimic; ce cantareste
        aici e ca omul care l-a scris a publicat 46 de articole in retea,
        adica s-a intors de 46 de ori. Asta spune incadrarea, ca cititorul sa
        nu vada „doar unul", ci „unul care a ramas".
      */}
      <section className="section">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Ce spun clienții</p>
            <h2 className="h2 mt-2">Un client care s-a întors de 46 de ori</h2>
          </div>
          <div className="mt-10">
            <ClientTestimonials />
          </div>
        </div>
      </section>

      {/* Conditii de publicare */}
      <section className="section bg-slate-50">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Condiții de publicare</p>
            <h2 className="h2 mt-2">Exact ce se întâmplă cu articolul tău</h2>
          </div>
          <details className="group mx-auto mt-6 max-w-4xl">
            <summary className="mx-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50">
              Vezi toate condițiile
              <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
            </summary>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {CONDITIONS.map((c) => (
              <li
                key={c.title}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                <span>
                  <strong className="text-brand-navy">{c.title}</strong>
                  <span className="mt-1 block text-sm text-slate-600">
                    {c.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          </details>
        </div>
      </section>

      {/*
        06.09.2026 — caseta cu IBAN-ul si beneficiarul a fost SCOASA de aici
        (proprietarul: „este pe traseul comenzii"). Datele de plata apar oricum
        pe /comanda/transfer, unde omul chiar plateste; pe pagina de vanzare
        ocupau un ecran intreg cu ceva ce nu vinde si ce nu-i trebuie inca.
        Faptul ca se poate plati prin OP e spus in oferta si in intrebari.
      */}

      {/*
        Schema FAQPage: aceleasi intrebari, citite de Google (rich results) si
        de modelele AI care recomanda servicii. Textul e cel din pagina, fara
        promisiuni in plus.
      */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />

      {/* Intrebari frecvente */}
      <section id="intrebari" className="scroll-mt-20 section bg-slate-50">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            <h2 className="h2 text-center">Întrebări frecvente</h2>
            <div className="mt-10 space-y-4">
              {FAQ.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-xl border border-slate-200 bg-white p-5"
                >
                  <summary className="cursor-pointer list-none font-semibold text-brand-navy marker:hidden">
                    <span className="flex items-center justify-between gap-4">
                      {f.q}
                      <span className="text-xl text-brand-red transition-transform group-open:rotate-45">
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="mt-3 text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="bg-brand-navy text-white">
        <div className="container py-16 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-brand-gold" />
          <h2 className="h2 mt-5 text-white">
            50 de ziare. 12 ore lucrătoare. 500 de lei.
          </h2>
          <p className="lead mx-auto mt-4 max-w-2xl text-white/85">
            Ofertă de intrare pentru clienți noi. Comanzi acum, trimiți articolul,
            iar în 12 ore lucrătoare ai lista cu toate cele 50 de linkuri.
          </p>
          <div className="mt-8">
            <PromoOffer showPrice={false} />
          </div>
          {/*
            Cine incaseaza cei 500 de lei, chiar sub ultimul buton. Un vizitator
            a cautat datele firmei pe site si nu le-a gasit — inainte de plata e
            exact momentul in care omul vrea sa verifice cu cine are de-a face.
          */}
          <div className="mx-auto mt-10 max-w-md text-left">
            <DateFirma dark />
          </div>
        </div>
      </section>

      {/* Consultantul raspunde la nesiguranta de dinainte de plata */}
      <OfferChatBubble />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-serif text-4xl font-bold text-brand-red">{value}</p>
      <p className="mt-1 text-sm uppercase tracking-wider text-brand-navy">
        {label}
      </p>
    </div>
  );
}
