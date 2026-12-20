export const SITE = {
  name: "MediaExpres",
  domain: "mediaexpress.ro",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://mediaexpress.ro",
  tagline: "Articolul tău în 50 de ziare românești în 12 ore lucrătoare",
  description:
    "Serviciu de distribuție comunicate de presă pe 50 de ziare românești + 46 de pagini de Facebook. Livrare în 12 ore lucrătoare, raport PDF, linkuri permanente.",
  email: "contact@mediaexpress.ro",
  phone: "+40 741 970 247",
  // Acelasi numar, in formatul cerut de wa.me: prefix de tara fara "+" si fara spatii.
  whatsapp: "40741970247",
  // Sediul social e in Botosani, nu in Bucuresti. Pana in 07.09.2026 aici scria
  // „Bucuresti, Romania" — aparea in footer si pe /contact la „Sediu", adica o
  // firma din Botosani se prezenta ca fiind din Bucuresti. Afisam doar orasul:
  // strada si numarul raman pe factura, unde ajung oricum la client.
  address: "Botoșani, România",
  schedule: "Luni – Vineri, 09:00 – 18:00",
  social: {
    facebook: "https://www.facebook.com/mediaexpress.ro",
    linkedin: "https://linkedin.com/company/mediaexpres",
  },
  // Datele de plata prin transfer bancar (OP). Apar in emailul cu lista si
  // oriunde oferim plata prin OP — factura pentru OP se emite manual.
  billing: {
    company: "LEGIO WEB DEVELOPMENT TOOLS S.R.L.",
    iban: "RO15BTRLRONCRT0652757201",
    bank: "Banca Transilvania",
  },
  // Identitatea juridica a firmei, afisata public. Un vizitator a intrebat cine
  // e firma din spatele site-ului si n-a gasit nicaieri — nici CUI, nici numar
  // de inregistrare. In plus site-ul spunea doua nume diferite: politica de
  // confidentialitate inventase o firma cu numele comercial, iar beneficiarul
  // de la OP e LEGIO WEB DEVELOPMENT TOOLS. Aici e singura sursa; paginile citesc
  // de aici, ca sa nu mai apara doua firme pe acelasi site.
  //
  // CUI-ul se scrie fara prefixul „RO": firma NU e platitoare de TVA.
  legal: {
    companyName: "Legio Web Development Tools S.R.L.",
    cui: "46466484",
    regCom: "J07/506/2022",
    // Doar orasul, fara strada — cerinta proprietarului.
    address: "Botoșani, România",
    vat: "Firma nu este plătitoare de TVA. Prețurile nu conțin TVA.",
    anpc: "https://anpc.ro/",
    anpcSal: "https://anpc.ro/ce-este-sal/",
    anpcSol: "https://ec.europa.eu/consumers/odr",
  },
};

export const NAV_LINKS = [
  { href: "/", label: "Acasă" },
  { href: "/pachete", label: "Pachete" },
  // Landingul reclamei. Un lead a scris ca a vazut reclama, a intrat pe site
  // si nu a mai gasit oferta — pagina nu era nicaieri in meniu.
  { href: "/oferta-500", label: "Ofertă 500 lei" },
  { href: "/reteaua-noastra", label: "Rețeaua noastră" },
  { href: "/blog", label: "Blog" },
  { href: "/despre", label: "Despre" },
  { href: "/contact", label: "Contact" },
];

export const FOOTER_LINKS = {
  servicii: [
    { href: "/pachete#standard", label: "Pachete Standard" },
    { href: "/alege-ziarele", label: "Alege singur ziarele" },
    { href: "/advertoriale", label: "Advertoriale în ziare online" },
    { href: "/publicare-comunicat-de-presa", label: "Publicare comunicat de presă" },
    { href: "/cat-costa-un-advertorial", label: "Cât costă un advertorial" },
    { href: "/ce-este-un-advertorial", label: "Ce este un advertorial" },
    { href: "/advertoriale-seo", label: "Advertoriale SEO" },
    { href: "/pachete#cazino", label: "Pachete Cazino" },
    { href: "/pachete#abonamente", label: "Abonamente lunare" },
    { href: "/generator-comunicat", label: "Generator AI gratuit" },
    { href: "/sabloane", label: "Șabloane comunicate" },
    { href: "/audit-mentiuni", label: "Audit mențiuni presă" },
    { href: "/oferta", label: "Ofertă advertoriale" },
    { href: "/comanda", label: "Comandă articol" },
  ],
  companie: [
    { href: "/despre", label: "Despre noi" },
    { href: "/blog", label: "Blog" },
    { href: "/contact", label: "Contact" },
    { href: "/reteaua-noastra", label: "Rețeaua noastră" },
    { href: "/recomanda", label: "Câștigă recomandând" },
    { href: "/parteneri", label: "Pentru agenții" },
  ],
  legal: [
    { href: "/legal/termeni", label: "Termeni și condiții" },
    { href: "/legal/confidentialitate", label: "Politica de confidențialitate" },
    { href: "/legal/cookies", label: "Politica de cookies" },
    { href: "/legal/gdpr", label: "GDPR" },
  ],
};

export const STATS = [
  { value: "50+", label: "ziare proprii" },
  { value: "50", label: "pagini Facebook" },
  { value: "12 ore lucrătoare", label: "timp de livrare" },
  { value: "10k+", label: "articole publicate" },
];
