/**
 * 20.12.2026 (owner: „implementează toate ideile") — texte gata scrise pentru parteneri.
 * Toate spun doar ce scrie și pe /oferta-500: 50 de ziare online, 46 de pagini de Facebook,
 * 12 ore lucrătoare, raport cu linkuri, articole permanente, promovare inclusă, 500 lei.
 * Fără cifre de trafic, fără promisiuni de vânzări sau de poziții în Google.
 */

export const DOMENII = [
  {
    k: "restaurant",
    t: "Restaurante, cafenele, pensiuni",
    v: (link: string) =>
      `Ai un restaurant, o cafenea sau o pensiune? 🍽️\nMeniul nou, un eveniment sau deschiderea unei locații pot ajunge în 50 de ziare online, cu un singur articol: textul tău, până la 5 poze și linkul către pagina ta. Publicat în 12 ore lucrătoare, rămâne online permanent. 500 lei.\n👉 ${link}`,
  },
  {
    k: "clinica",
    t: "Clinici și cabinete medicale",
    v: (link: string) =>
      `Ai o clinică sau un cabinet? 🩺\nPrezintă-ți medicii, serviciile sau un cabinet nou în 50 de ziare online, cu un singur articol informativ. Publicat în 12 ore lucrătoare, cu raport cu toate linkurile; articolele rămân online permanent. 500 lei.\n👉 ${link}`,
  },
  {
    k: "imobiliare",
    t: "Imobiliare și dezvoltatori",
    v: (link: string) =>
      `Vinzi sau construiești locuințe? 🏠\nUn proiect nou, o etapă finalizată sau o ofertă pot apărea în 50 de ziare online din toată țara, cu poze și link către site-ul tău. Un singur articol, publicat în 12 ore lucrătoare, cu raport cu toate linkurile. 500 lei.\n👉 ${link}`,
  },
  {
    k: "magazin",
    t: "Magazine online",
    v: (link: string) =>
      `Ai un magazin online? 🛒\nLansarea unui produs sau o campanie pot ajunge în 50 de ziare online, cu până la 3 linkuri către magazinul tău, care rămân permanent. Un singur articol, publicat în 12 ore lucrătoare. 500 lei.\n👉 ${link}`,
  },
  {
    k: "constructii",
    t: "Construcții, meșteri, servicii",
    v: (link: string) =>
      `Ai o firmă de construcții sau de servicii? 🧱\nArată-ți lucrările în 50 de ziare online: un articol despre firma ta, cu poze și link către site, publicat în 12 ore lucrătoare. Rămâne online permanent și îl poți arăta oricărui client. 500 lei.\n👉 ${link}`,
  },
];

/** Întrebările pe care le pun clienții cel mai des; răspunsurile vin din lib/faq-oferta.ts. */
export const INTREBARI_PARTENER = [
  "Cum plătesc și primesc factură?",
  "E același articol copiat pe toate ziarele?",
  "Sunt ziare reale sau site-uri fantomă?",
  "Îmi aduce vizitatori pe site?",
  "Primesc linkuri către site? Mă ajută la SEO?",
  "Pot alege în cât timp apar articolele?",
  "Pot să-mi scriu eu articolul?",
  "Articolele rămân online permanent?",
];

/** Raportul real arătat și pe /cum-comanzi. */
export const RAPORT_EXEMPLU = "/raport/-_8BkF1L410hb2oFATe9uA4n06SppLAz";
