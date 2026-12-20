import { nr } from "@/data/cifre";

/**
 * 20.12.2026 — întrebările ofertei de 500 de lei, mutate aici din app/oferta-500/page.tsx ca să le
 * poată folosi și contul partenerului (aceleași răspunsuri, un singur loc de schimbat).
 */
// Intrebarile se construiesc cu cifrele LIVE ale retelei (vezi lib/cifre-live.ts),
// de aceea sunt o functie, nu o constanta.
export function buildFaq(articole30z: number | null) {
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
