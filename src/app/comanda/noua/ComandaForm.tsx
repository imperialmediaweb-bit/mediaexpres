"use client";

import { useEffect, useRef, useState } from "react";
import { VARIANTE_AFLAT } from "@/lib/aflat-de-la-variante";
import { Loader2, Upload, X, Search, CheckCircle2, Sparkles, RefreshCw, Camera, FileText, Clock, ArrowRight, ArrowLeft, MessageCircle, Check, Link as LinkIcon } from "lucide-react";
import { RitmSelect } from "@/components/forms/RitmSelect";
import { RITM_IMPLICIT, type RitmId } from "@/lib/ritm";
import {
  signAndUpload,
  reportUploadError,
  UPLOAD_FALLBACK_HINT,
  type Uploaded,
} from "@/lib/upload-client";
import { trackGaEvent } from "@/components/analytics/GoogleAnalytics";
import { SITE } from "@/data/site";
import { ContentDeclaration } from "@/components/forms/ContentDeclaration";
import { FbBoostSelect } from "@/components/forms/FbBoostSelect";
import { CONTENT_DECLARATION_ERROR, TITLU_DE_PROPUS, FARA_POZE_AVERTISMENT } from "@/lib/content-policy";
import { FormError } from "@/components/forms/FormError";
import { importaDocx, importaLink, mesajImportDocx, type DocxImportat } from "@/lib/docx-client";
import { comprimaPoza } from "@/lib/comprima-poza";
import { AlegeZona } from "@/components/pricing/AlegeZona";
import { felAlegere } from "@/lib/zona-pachet";
import { useSursaWhatsApp } from "@/hooks/useSursaWhatsApp";

type Varianta = "am" | "scrieti" | "dupa";
type Tip = "advertorial" | "comunicat" | "seo";

const TIPURI: { id: Tip; nume: string; desc: string }[] = [
  { id: "advertorial", nume: "Advertorial", desc: "prezintă firma și serviciile, cu îndemn la final" },
  { id: "comunicat", nume: "Comunicat de presă", desc: "o știre despre firmă, ton de ziar" },
  { id: "seo", nume: "Articol SEO", desc: "ghid util, construit pe o căutare din Google" },
];

/**
 * 17.10.2026 — formularul de comanda de DINAINTE de plata. Clientul isi pune
 * firma (cautata la ANAF dupa CUI), articolul (al lui, scris de noi din site,
 * sau „il trimit dupa plata"), pozele si ritmul, apoi alege cum plateste pe
 * /comanda/plata/[ref]. Vede ce cumpara inainte sa i se ceara banii.
 */
export function ComandaForm({
  packageId,
  price,
  isCasino,
  initialEmail = "",
  initialAlegere = "",
  initialReseller = false,
  initialCod = "",
}: {
  packageId: string;
  price: number;
  isCasino: boolean;
  initialEmail?: string;
  initialAlegere?: string;
  initialReseller?: boolean;
  initialCod?: string;
}) {
  const fel = felAlegere(packageId);
  const [alegere, setAlegere] = useState(initialAlegere);
  const [f, setF] = useState({
    email: initialEmail,
    contactPhone: "",
    companyName: "",
    companyCui: "",
    companyAddress: "",
    title: "",
    body: "",
    siteUrl: "",
    linkNotes: "",
    brief: "",
    cuvinteCheie: "",
  });
  // Firma gasita la ANAF: numele si adresa nu se mai scriu de mana.
  const [firma, setFirma] = useState<{ nume: string; adresa: string; inactiva: boolean } | null>(null);
  const [anafManual, setAnafManual] = useState(false);
  // 13.12.2026 (owner: „da, factură pe nume") — persoană fizică, fără CUI.
  const [pf, setPf] = useState(false);
  // secțiunea unde e câmpul care lipsește: mesajul apare acolo, iar pagina urcă la el
  const [eroareLa, setEroareLa] = useState<string | null>(null);
  const [cautCui, setCautCui] = useState(false);
  const [cuiEroare, setCuiEroare] = useState<string | null>(null);

  const [varianta, setVarianta] = useState<Varianta>("am");
  // 13.12.2026 (owner: „hai", etapa A) — formularul pe 3 pași. Vechiul: ?v=vechi.
  const [wiz, setWiz] = useState(true);
  const [pasW, setPasW] = useState<1 | 2 | 3>(1);
  const sursaWa = useSursaWhatsApp();
  // pasul 2, „Am articolul”: cum ni-l dă (fișier, link sau lipit)
  const [sursa, setSursa] = useState<"fisier" | "link" | "lipesc">("fisier");
  const [tip, setTip] = useState<Tip>("advertorial");
  const [generez, setGenerez] = useState(false);
  const [generat, setGenerat] = useState(0);
  // Linkurile din lista au fost puse de noi (propuse), nu scrise de client.
  const [linkuriAuto, setLinkuriAuto] = useState(false);

  const [images, setImages] = useState<Uploaded[]>([]);
  const [captura, setCaptura] = useState(false);
  const [uniquePerSite, setUniquePerSite] = useState(true);
  const [facebookOptIn, setFacebookOptIn] = useState(true);
  const [vitrinaOk, setVitrinaOk] = useState(true);
  // 02.12.2026 (owner: „sa nu mai pui implicit... poate oamenii nu stiu") — implicit dofollow; sponsored doar bifat.
  const [linkuriSponsored, setLinkuriSponsored] = useState(false);
  const [resellerFaraMarca, setResellerFaraMarca] = useState(initialReseller);
  const [ritm, setRitm] = useState<RitmId>(RITM_IMPLICIT);
  const [fbBoostPaper, setFbBoostPaper] = useState("");
  const [contentDeclaration, setContentDeclaration] = useState(false);
  // 19.11.2026 — „De unde ați aflat de noi?", obligatoriu.
  const [aflatDeLa, setAflatDeLa] = useState("");
  // 20.12.2026 — codul de recomandare al unui partener (verificat pe loc, doar ca să-i spunem omului dacă e bun).
  const [codPartener, setCodPartener] = useState(initialCod);
  const [codStare, setCodStare] = useState<"" | "ok" | "nu">("");
  const verificaCod = async (v: string) => {
    if (v.trim().length < 3) return setCodStare("");
    try {
      const r = await fetch(`/api/afiliati/cod?c=${encodeURIComponent(v.trim())}`);
      setCodStare((await r.json()).ok ? "ok" : "nu");
    } catch {
      setCodStare("");
    }
  };
  const [linkImport, setLinkImport] = useState("");
  const [optiuniDeschise, setOptiuniDeschise] = useState(false);
  const [faraPozeConfirmat, setFaraPozeConfirmat] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function set(k: keyof typeof f, v: string) {
    setF((prev) => ({ ...prev, [k]: v }));
  }

  async function cautaFirma() {
    if (cautCui) return;
    setCuiEroare(null);
    setCautCui(true);
    try {
      const res = await fetch(`/api/anaf?cui=${encodeURIComponent(f.companyCui)}`);
      const j = await res.json();
      if (j.ok) {
        setFirma(j.firma);
        setAnafManual(false);
        setF((p) => ({ ...p, companyCui: j.firma.cui, companyName: j.firma.nume, companyAddress: j.firma.adresa }));
      } else {
        setFirma(null);
        setCuiEroare(j.error || "Nu am găsit firma.");
        if (j.anafIndisponibil) setAnafManual(true);
      }
    } catch {
      setCuiEroare("ANAF nu răspunde acum. Completează numele firmei și adresa de mână.");
      setAnafManual(true);
    } finally {
      setCautCui(false);
    }
  }

  async function genereaza(): Promise<boolean> {
    if (generez) return false;
    setError(null);
    if (f.siteUrl.trim().length < 4) {
      setError("Scrie adresa site-ului firmei, ca să avem de unde lua informațiile.");
      return false;
    }
    setGenerez(true);
    try {
      const res = await fetch("/api/articol/genereaza", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: f.siteUrl,
          brief: f.brief,
          companyName: f.companyName || undefined,
          tip,
          cuvinteCheie: f.cuvinteCheie || undefined,
          // Linkurile propuse la generarea trecuta nu sunt alegerea clientului.
          linkuri: linkuriAuto ? undefined : f.linkNotes || undefined,
          isCasino,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || "Generarea a eșuat.");
      setF((p) => ({
        ...p,
        title: j.article.title,
        body: j.article.body,
        linkNotes: !p.linkNotes.trim() || linkuriAuto ? j.linkuriPropuse || p.linkNotes : p.linkNotes,
      }));
      if (!f.linkNotes.trim() || linkuriAuto) setLinkuriAuto(Boolean(j.linkuriPropuse));
      setGenerat((n) => n + 1);
      trackGaEvent("generate_article", { tip });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generarea a eșuat.");
      return false;
    } finally {
      setGenerez(false);
    }
  }

  /**
   * Textul lipit din Word sau de pe un site vine si ca HTML, cu linkurile pe
   * cuvinte. In casuta ramane doar textul, deci linkurile le scoatem de aici
   * si le trecem in lista „cuvant → adresa", ca sa nu se piarda pe drum.
   */
  function prindeLinkuri(html: string) {
    if (!html) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const gasite: string[] = [];
    doc.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href") || "";
      const text = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (!/^https?:\/\//i.test(href) || !text) return;
      const linie = `${text} → ${href}`;
      if (!gasite.includes(linie)) gasite.push(linie);
    });
    if (!gasite.length) return;
    setF((p) => {
      const existente = p.linkNotes.split("\n").map((l) => l.trim()).filter(Boolean);
      const noi = gasite.filter((l) => !existente.includes(l));
      return { ...p, linkNotes: [...existente, ...noi].join("\n").slice(0, 4000) };
    });
    setNotice(`Am găsit ${gasite.length} ${gasite.length === 1 ? "link" : "linkuri"} în textul lipit și ${gasite.length === 1 ? "l-am trecut" : "le-am trecut"} mai jos, la „Linkurile dorite”.`);
  }

  async function handleUpload(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    setUploading(true);
    try {
      const next = [...images];
      const alese = Array.from(list);
      const probleme: string[] = [];
      for (const ales of alese) {
        if (next.length >= 5) {
          probleme.push(`Se pot pune cel mult 5 poze; ai ales ${alese.length}, restul nu au fost puse.`);
          break;
        }
        // 11.12.2026 — pozele de telefon se micșorează aici, nu se mai refuză.
        const file = await comprimaPoza(ales);
        try {
          next.push(await signAndUpload(file));
        } catch {
          probleme.push(`„${file.name}" (${(file.size / 1024 / 1024).toFixed(1)}MB) nu s-a putut urca — trimite-o pe WhatsApp la ${SITE.phone}.`);
        }
      }
      if (probleme.length) setError(probleme.join(" "));
      setImages(next);
      if (next.length) setFaraPozeConfirmat(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Eroare la încărcare";
      reportUploadError("comanda/noua:images", msg);
      setError(`${msg} ${UPLOAD_FALLBACK_HINT}`);
    } finally {
      setUploading(false);
    }
  }

  async function capturaSite() {
    if (captura || images.length >= 5) return;
    setError(null);
    if (f.siteUrl.trim().length < 4) {
      setError("Scrie mai întâi adresa site-ului firmei.");
      return;
    }
    setCaptura(true);
    try {
      const res = await fetch("/api/captura-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteUrl: f.siteUrl }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || "Nu am putut face captura.");
      setImages((prev) => [...prev, j.poza].slice(0, 5));
      setFaraPozeConfirmat(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nu am putut face captura.");
    } finally {
      setCaptura(false);
    }
  }

  async function importDocx(file: File) {
    if (importing) return;
    setError(null);
    setNotice(null);
    setImporting(true);
    try {
      aplicaImport(await importaDocx(file));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Nu am putut citi documentul Word.";
      reportUploadError("comanda/noua:docx", msg, { name: file.name, size: file.size, type: file.type });
      setError(`${msg} Poți lipi textul în casetă și urca pozele separat.`);
    } finally {
      setImporting(false);
    }
  }

  async function importDinLink() {
    if (importing || !linkImport.trim()) return;
    setError(null);
    setNotice(null);
    setImporting(true);
    try {
      aplicaImport(await importaLink(linkImport.trim()));
      setLinkImport("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Nu am putut citi linkul.";
      reportUploadError("comanda/noua:link", msg, { name: linkImport.slice(0, 200), size: 0, type: "link" });
      setError(msg);
    } finally {
      setImporting(false);
    }
  }

  function aplicaImport(d: DocxImportat) {
    {
      const room = Math.max(0, 5 - images.length);
      setF((prev) => ({
        ...prev,
        title: prev.title.trim() ? prev.title : d.title,
        body: d.body || prev.body,
        linkNotes: d.linkNotes
          ? prev.linkNotes.trim()
            ? `${prev.linkNotes.trim()}\n${d.linkNotes}`
            : d.linkNotes
          : prev.linkNotes,
      }));
      const noi = d.images.slice(0, room).map((i) => ({ url: i.url, name: i.name }));
      if (noi.length) {
        setImages((prev) => [...prev, ...noi]);
        setFaraPozeConfirmat(false);
      }
      setNotice(mesajImportDocx(d, room));
    }
  }

  // 28.11.2026 — unde se opresc oamenii (lib/funnel-comanda.ts): fiecare pas o
  // singura data pe vizitator; erorile de validare de fiecare data.
  const sid = useRef("");
  const pasiTrimisi = useRef(new Set<string>());
  function pas(nume: string, eroare?: string) {
    try {
      if (!sid.current) {
        let v = "";
        try { v = sessionStorage.getItem("me_sid") || ""; } catch { /* privat */ }
        if (!v) {
          v = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 20);
          try { sessionStorage.setItem("me_sid", v); } catch { /* privat */ }
        }
        sid.current = v;
      }
      if (nume !== "eroare") {
        if (pasiTrimisi.current.has(nume)) return;
        pasiTrimisi.current.add(nume);
      }
      void fetch("/api/comanda/pas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sid: sid.current, pas: nume, ...(eroare ? { eroare } : {}) }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      /* masuratoarea nu strica niciodata formularul */
    }
  }
  useEffect(() => { pas("deschis"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (firma) pas("cui_gasit"); }, [firma]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (varianta === "dupa") pas("dupa_plata"); }, [varianta]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (f.body.trim().length >= 100) pas("articol"); }, [f.body]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (error) pas("eroare", error); }, [error]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ciorna în browser: la reîncărcare sau „înapoi” nu se pierde nimic.
  const CHEIE_CIORNA = "me_comanda_ciorna_v1";
  const ciornaGata = useRef(false);
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("v") === "vechi") setWiz(false);
      const c = JSON.parse(window.localStorage.getItem(CHEIE_CIORNA) || "null");
      if (c && c.packageId === packageId && Date.now() - (c.la || 0) < 7 * 864e5) {
        setF((p) => ({ ...p, ...c.f, email: p.email || c.f?.email || "" }));
        if (c.varianta) setVarianta(c.varianta);
        if (c.pasW) setPasW(c.pasW);
        if (c.pf) { setPf(true); setAnafManual(true); }
        if (c.firma) setFirma(c.firma);
        if (Array.isArray(c.images)) setImages(c.images);
      }
    } catch {
      /* fără ciornă */
    }
    ciornaGata.current = true;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ciornaGata.current) return;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(CHEIE_CIORNA, JSON.stringify({ packageId, la: Date.now(), f, varianta, pasW, pf, firma, images }));
      } catch {
        /* browser fără spațiu / privat */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [f, varianta, pasW, pf, firma, images, packageId]);

  function urcaLa(id: string) {
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }
  // 13.12.2026 (owner: „da") — „înapoi” de la telefon duce la pasul anterior,
  // nu afară din formular: fiecare pas e o intrare în istoricul browserului.
  const pasiPusi = useRef(0);
  function mergiLa(p: 1 | 2 | 3) {
    setError(null);
    setEroareLa(null);
    setPasW(p);
    if (p === 2) pas("wizard_pas2");
    if (p === 3) pas("wizard_pas3");
    if (wiz) {
      try {
        window.history.pushState({ ...(window.history.state || {}), mePas: p }, "");
        pasiPusi.current += 1;
      } catch {
        /* fără istoric: butoanele de pe pagină merg oricum */
      }
    }
    urcaLa("comanda-wizard");
  }
  function inapoi() {
    if (pasiPusi.current > 0) {
      window.history.back(); // popstate pune pasul anterior
      return;
    }
    const p = pasW === 3 && varianta !== "dupa" ? 2 : 1;
    setError(null);
    setEroareLa(null);
    setPasW(p);
    try { window.history.replaceState({ ...(window.history.state || {}), mePas: p }, ""); } catch { /* nimic */ }
    urcaLa("comanda-wizard");
  }
  // intrarea curentă din istoric ține mereu pasul afișat (și după ciorna restaurată)
  useEffect(() => {
    if (!wiz) return;
    try { window.history.replaceState({ ...(window.history.state || {}), mePas: pasW }, ""); } catch { /* nimic */ }
  }, [wiz, pasW]);
  useEffect(() => {
    if (!wiz) return;
    const laInapoi = (e: PopStateEvent) => {
      const p = e.state?.mePas;
      if (p !== 1 && p !== 2 && p !== 3) return;
      pasiPusi.current = Math.max(0, pasiPusi.current - 1);
      setError(null);
      setEroareLa(null);
      setPasW(p);
      urcaLa("comanda-wizard");
    };
    window.addEventListener("popstate", laInapoi);
    return () => window.removeEventListener("popstate", laInapoi);
  }, [wiz]); // eslint-disable-line react-hooks/exhaustive-deps
  function arataEroare(mesaj: string, unde: string) {
    setError(mesaj);
    setEroareLa(unde);
    urcaLa(unde);
  }
  async function continua() {
    if (pasW === 1) {
      if (fel !== null && !alegere) {
        arataEroare(fel === "zona" ? "Alege zona în care vrei ziarele." : "Alege ziarul județean.", "zona-alegere");
        return;
      }
      mergiLa(varianta === "dupa" ? 3 : 2);
      return;
    }
    if (pasW === 2) {
      if (varianta === "scrieti" && f.body.trim().length < 100) {
        if (f.siteUrl.trim().length < 4) {
          arataEroare("Scrie adresa site-ului firmei (ex. firma.ro) și îți scriem noi articolul.", "sectiune-articol");
          return;
        }
        if (await genereaza()) setNotice("Gata, am scris articolul din site-ul tău. Citește-l, schimbă ce vrei și apasă „Continuă”.");
        return;
      }
      if (f.body.trim().length < 100) {
        arataEroare("Articolul trebuie să aibă minimum 100 de caractere. Lipește textul sau încarcă fișierul Word.", "sectiune-articol");
        return;
      }
      mergiLa(3);
    }
  }

  // Cand emailul si telefonul sunt scrise, proprietarul afla imediat (o singura
  // data), ca sa poata suna chiar daca omul nu termina comanda.
  const contactTrimis = useRef(false);
  useEffect(() => {
    if (contactTrimis.current) return;
    const email = f.email.trim();
    const phone = f.contactPhone.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email) || phone.replace(/\D/g, "").length < 10) return;
    const t = setTimeout(() => {
      contactTrimis.current = true;
      pas("email_telefon");
      void fetch("/api/comanda/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone, packageId }),
      }).catch(() => {});
    }, 2500);
    return () => clearTimeout(t);
  }, [f.email, f.contactPhone, packageId]);

  async function submit() {
    if (busy) return;
    pas("apasat_trimite");
    const dupa = varianta === "dupa";
    // 11.12.2026 (owner: „de ce se chinuie? … pune site și scrie-l") — clientul
    // alege „Scrieți-l voi” și apasă Trimite fără articol. Îi spunem exact ce
    // lipsește; dacă a pus site-ul, scriem articolul singuri, pe loc.
    if (varianta === "scrieti" && f.body.trim().length < 100) {
      if (wiz) setPasW(2);
      if (f.siteUrl.trim().length < 4) {
        setError("Scrie mai sus adresa site-ului firmei (ex. firma.ro) și îți scriem noi articolul.");
        if (wiz) { setEroareLa("sectiune-articol"); urcaLa("sectiune-articol"); }
        return;
      }
      if (await genereaza()) {
        setNotice("Am scris articolul din site-ul tău — e mai sus. Citește-l, schimbă ce vrei și apasă din nou „Trimite comanda și alege plata”.");
      }
      return;
    }
    // 13.12.2026 — eroarea apărea jos, lângă buton, iar câmpul gol era sus:
    // 13 din 14 erori în 3 zile erau „emailul", adică oameni care nu-l văzuseră.
    // Acum pagina urcă singură la câmpul care lipsește.
    const verificari: [boolean, string, string][] = [
      [!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(f.email.trim()),
        "Scrie o adresă de email validă — acolo primești factura și raportul.", "sectiune-date"],
      [f.contactPhone.replace(/\D/g, "").length < 9, "Scrie numărul de telefon.", "sectiune-date"],
      [!pf && f.companyCui.replace(/\D/g, "").length < 2, "Scrie CUI-ul firmei și apasă „Caută firma” — sau bifează „Sunt persoană fizică”.", "firma-factura"],
      [!pf && !firma && !anafManual, "Apasă „Caută firma”, ca să completăm datele de facturare de la ANAF.", "firma-factura"],
      [f.companyName.trim().length < 2, pf ? "Scrie numele și prenumele, pentru factură." : "Scrie denumirea firmei, pentru factură.", "firma-factura"],
      [f.companyAddress.trim().length < 5, "Scrie adresa de facturare.", "firma-factura"],
      [!dupa && f.body.trim().length < 100,
        "Articolul trebuie să aibă minimum 100 de caractere — sau alege „Îl trimit după plată”.", "sectiune-articol"],
      [!contentDeclaration, CONTENT_DECLARATION_ERROR, ""],
      [fel !== null && !alegere, fel === "zona" ? "Alege zona în care vrei ziarele." : "Alege ziarul județean.", wiz ? "zona-alegere" : ""],
    ];
    for (const [gresit, mesaj, unde] of verificari) {
      if (gresit) {
        setError(mesaj);
        setEroareLa(unde || null);
        if (wiz && unde === "sectiune-articol") setPasW(2);
        if (wiz && unde === "zona-alegere") setPasW(1);
        // după FormError (care se aduce singur în ecran), urcăm la câmpul care lipsește
        if (unde) setTimeout(() => document.getElementById(unde)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
        return;
      }
    }
    if (!dupa && images.length === 0 && !faraPozeConfirmat) {
      setFaraPozeConfirmat(true);
      setError(FARA_POZE_AVERTISMENT);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/comanda/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          isCasino,
          ...(alegere ? { alegere } : {}),
          email: f.email.trim(),
          contactPhone: f.contactPhone,
          companyName: f.companyName,
          companyCui: pf ? "" : f.companyCui,
          persoanaFizica: pf,
          companyAddress: f.companyAddress,
          title: dupa ? TITLU_DE_PROPUS : f.title.trim() || TITLU_DE_PROPUS,
          body: dupa ? "" : f.body,
          siteUrl: f.siteUrl,
          linkNotes: f.linkNotes,
          images,
          featuredIndex: 0,
          facebookOptIn,
          vitrinaOk,
          linkuriSponsored,
          resellerFaraMarca,
          uniquePerSite,
          ritm,
          contentDeclaration,
          aflatDeLa,
          codPartener: codPartener.trim() || undefined,
          fbBoostPaper,
          articolDupa: dupa,
          plata: "later",
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || "Eroare");
      trackGaEvent("add_payment_info", { value: price, currency: "RON" });
      pas("trimis");
      try { window.localStorage.removeItem(CHEIE_CIORNA); } catch { /* nimic */ }
      window.location.href = `/comanda/plata/${j.ref}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare");
      setBusy(false);
    }
  }

  const label = "mb-1 block text-sm font-medium text-slate-700";
  const input = wiz
    ? "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-brand-navy focus:outline-none focus:ring-4 focus:ring-brand-navy/10"
    : "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-navy focus:outline-none";
  const tab = (activ: boolean) =>
    `flex flex-1 items-start gap-2 rounded-xl border-2 p-3 text-left transition ${
      activ ? "border-brand-red bg-red-50/60" : "border-slate-200 bg-white hover:border-slate-400"
    }`;

  // Pasul pe care e vizibilă o secțiune (în formularul vechi, toate).
  const vizibil = (p: number) => (!wiz || pasW === p ? "" : "hidden");
  const totalPasi = varianta === "dupa" ? 2 : 3;
  const nrPas = varianta === "dupa" && pasW === 3 ? 2 : pasW;
  const ETICHETE = varianta === "dupa" ? ["Alegi varianta", "Datele pentru factură"] : ["Alegi varianta", "Articolul", "Datele pentru factură"];
  const OPTIUNI: { id: Varianta; titlu: string; text: string; Icon: typeof FileText; insigna?: string }[] = [
    { id: "am", titlu: "Am articolul", text: "Îl lipesc aici sau încarc fișierul Word.", Icon: FileText },
    { id: "scrieti", titlu: "Scrieți-l voi", text: "Ne dai site-ul firmei și îl scriem noi, gratuit, în aproximativ un minut.", Icon: Sparkles, insigna: "Cel mai simplu" },
    { id: "dupa", titlu: "Plătesc acum, trimit articolul după", text: "Primești pe email un link unde ne trimiți articolul și pozele.", Icon: Clock },
  ];
  const ajutorWa = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Bună! Completez comanda pe site (pasul ${nrPas} din ${totalPasi}) și am o întrebare.${sursaWa ? ` ${sursaWa}` : ""}`)}`;

  return (
    <div id="comanda-wizard" className="scroll-mt-24 space-y-5 sm:space-y-6">
      {wiz && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-bold uppercase tracking-wide text-brand-red">Pasul {nrPas} din {totalPasi}</span>
            <span className="font-medium text-slate-600">{ETICHETE[nrPas - 1]}</span>
          </div>
          <div className="mt-2.5 flex gap-1.5" aria-hidden>
            {ETICHETE.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < nrPas ? "bg-brand-red" : "bg-slate-200"}`} />
            ))}
          </div>
        </div>
      )}

      {wiz && pasW === 1 && (
        <section className="animate-fade-in-up motion-reduce:animate-none rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="font-serif text-xl font-bold text-brand-navy sm:text-2xl">Cum vrei să începem?</h2>
          <p className="mt-1 text-sm text-slate-600">Alege varianta potrivită pentru tine. O poți schimba oricând.</p>
          <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Cum trimiți articolul">
            {OPTIUNI.map((o) => {
              const activ = varianta === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={activ}
                  onClick={() => setVarianta(o.id)}
                  className={`group relative flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all duration-200 ${
                    activ ? "border-brand-red bg-red-50/50 shadow-md" : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
                  }`}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${activ ? "bg-brand-red text-white" : "bg-slate-100 text-brand-navy"}`}>
                    <o.Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-brand-navy">{o.titlu}</span>
                      {o.insigna && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">{o.insigna}</span>}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-slate-600">{o.text}</span>
                  </span>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${activ ? "border-brand-red bg-brand-red text-white" : "border-slate-300"}`}>
                    {activ && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
          {/* 13.12.2026 (owner: „da, că mulți vin pe WhatsApp") */}
          <div className="mt-5 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400" aria-hidden>
            <span className="h-px flex-1 bg-slate-200" /> sau <span className="h-px flex-1 bg-slate-200" />
          </div>
          <a
            href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Bună ziua! Vreau să comand oferta de ${price.toLocaleString("ro")} lei pentru 50 de ziare.${sursaWa ? ` ${sursaWa}` : ""}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => pas("comanda_whatsapp")}
            className="mt-4 flex items-center gap-4 rounded-2xl border-2 border-[#25D366]/40 bg-[#25D366]/5 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#25D366] hover:shadow-sm"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold text-brand-navy">Prefer să comand pe WhatsApp</span>
              <span className="mt-0.5 block text-sm leading-snug text-slate-600">Ne scrii, ne trimiți articolul și pozele acolo, iar noi facem restul.</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#1a9e4b]" />
          </a>
        </section>
      )}

      {fel && (
        <section id="zona-alegere" className={`scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 ${vizibil(1)}`}>
          {error && eroareLa === "zona-alegere" && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <AlegeZona fel={fel} valoare={alegere} onChange={setAlegere} />
        </section>
      )}

      <section id="sectiune-date" className={`scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 ${vizibil(3)} ${wiz ? "animate-fade-in-up motion-reduce:animate-none rounded-2xl shadow-sm" : ""}`}>
        {/* 28.10.2026 — emailul si telefonul primele: din 23.10, nimeni venit
            de pe telefon n-a trecut de CUI, care era primul camp. */}
        {error && eroareLa === "sectiune-date" && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <h2 className="font-serif text-lg font-bold text-brand-navy">{wiz ? "Unde îți trimitem factura și raportul" : "1. Datele tale"}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>Email *</label>
            <input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} className={input} placeholder="nume@firma.ro" />
            <p className="mt-1 text-xs text-slate-500">Aici primești factura și raportul cu linkurile.</p>
          </div>
          <div>
            <label className={label}>Telefon *</label>
            <input type="tel" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} className={input} placeholder="07xx xxx xxx" />
          </div>
        </div>
        {/* 28.11.2026 — cine scria emailul si telefonul se oprea la articol
            (FreshPhone). Imediat dupa contact: plata intai, articolul dupa. */}
        {!wiz && /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(f.email.trim()) && f.contactPhone.replace(/\D/g, "").length >= 10 && (
          varianta === "dupa" ? (
            <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              ✓ Ai ales: plătești acum, iar articolul și pozele ni le trimiți după plată, pe email sau pe WhatsApp.
              Mai scrie doar CUI-ul firmei, pentru factură.
            </p>
          ) : (
            <div className="mt-4 rounded-lg border-2 border-brand-red bg-red-50 p-4">
              <p className="text-sm font-semibold text-brand-navy">Nu ai articolul la tine acum?</p>
              <p className="mt-1 text-sm text-slate-700">
                Plătești acum, iar articolul și pozele ni le trimiți după, pe email sau pe WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => {
                  setVarianta("dupa");
                  document.getElementById("firma-factura")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="mt-3 w-full rounded-lg bg-brand-red px-4 py-3 text-base font-bold text-white shadow transition hover:bg-brand-red/90"
              >
                Plătesc acum, trimit articolul după
              </button>
            </div>
          )
        )}
        <h3 id="firma-factura" className="mt-6 scroll-mt-24 text-sm font-bold text-brand-navy">{pf ? "Datele tale, pentru factură" : "Firma, pentru factură"}</h3>
        {error && eroareLa === "firma-factura" && <p className="mt-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={pf}
            onChange={(e) => {
              setPf(e.target.checked);
              setAnafManual(e.target.checked);
              setFirma(null);
              if (e.target.checked) setF((p) => ({ ...p, companyCui: "", companyName: "", companyAddress: "" }));
            }}
          />
          Sunt persoană fizică (fără firmă) — factura se face pe numele meu
        </label>
        {!pf && (<>
        <p className="mt-1 text-sm text-slate-600">
          Scrie CUI-ul și apasă „Caută firma” — numele și adresa le luăm de la ANAF.{" "}
          <strong>Factura se emite automat pe aceste date</strong>, deci verifică-le.
        </p>
        <div className="mt-4">
          <label className={label}>CUI *</label>
          <div className="flex gap-2">
            <input
              value={f.companyCui}
              onChange={(e) => {
                set("companyCui", e.target.value);
                setFirma(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void cautaFirma();
                }
              }}
              className={input}
              placeholder="ex. 12345678 sau RO12345678"
              inputMode="numeric"
            />
            <button
              type="button"
              onClick={cautaFirma}
              disabled={cautCui || f.companyCui.trim().length < 2}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {cautCui ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Caută firma
            </button>
          </div>
          {cuiEroare && <p className="mt-2 text-sm text-red-700">{cuiEroare}</p>}
          {firma && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-emerald-900">{firma.nume}</p>
                <p className="text-emerald-900/80">{firma.adresa}</p>
                {firma.inactiva && (
                  <p className="mt-1 text-amber-800">Atenție: ANAF arată firma ca inactivă fiscal.</p>
                )}
                <p className="mt-1 text-xs text-emerald-800/80">Date de la ANAF — așa apar pe factură.</p>
              </div>
            </div>
          )}
        </div>
        </>)}
        {anafManual && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>{pf ? "Nume și prenume *" : "Denumire firmă *"}</label>
              <input value={f.companyName} onChange={(e) => set("companyName", e.target.value)} className={input} placeholder={pf ? "Ion Popescu" : "Firma Mea SRL"} />
            </div>
            <div>
              <label className={label}>Adresă *</label>
              <input value={f.companyAddress} onChange={(e) => set("companyAddress", e.target.value)} className={input} placeholder="Str., nr., oraș, județ" />
            </div>
          </div>
        )}
      </section>

      <section id="sectiune-articol" className={`scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 ${vizibil(2)} ${wiz ? "animate-fade-in-up motion-reduce:animate-none rounded-2xl shadow-sm" : ""}`}>
        {error && eroareLa === "sectiune-articol" && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <h2 className="font-serif text-lg font-bold text-brand-navy">{wiz ? (varianta === "scrieti" ? "Îți scriem noi articolul" : "Articolul tău") : "2. Articolul"}</h2>
        {wiz && (
          <p className="mt-1 text-sm text-slate-600">
            {varianta === "scrieti" ? "Scrie adresa site-ului firmei. Citim site-ul și scriem articolul în aproximativ un minut." : "Lipește textul sau încarcă fișierul Word. Minimum 100 de caractere."}{" "}
            <button type="button" onClick={() => mergiLa(1)} className="font-semibold text-brand-red underline-offset-2 hover:underline">Schimbă varianta</button>
          </p>
        )}
        <div className={`mt-4 flex-col gap-2 sm:flex-row ${wiz ? "hidden" : "flex"}`}>
          <button type="button" className={tab(varianta === "am")} onClick={() => setVarianta("am")}>
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-brand-navy" />
            <span>
              <span className="block text-sm font-bold text-brand-navy">Am articolul</span>
              <span className="block text-xs text-slate-600">îl lipesc sau încarc Word-ul</span>
            </span>
          </button>
          <button type="button" className={tab(varianta === "scrieti")} onClick={() => setVarianta("scrieti")}>
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
            <span>
              <span className="block text-sm font-bold text-brand-navy">Scrieți-l voi</span>
              <span className="block text-xs text-slate-600">din site-ul firmei, gata în 30 de secunde</span>
            </span>
          </button>
          <button type="button" className={tab(varianta === "dupa")} onClick={() => setVarianta("dupa")}>
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
            <span>
              <span className="block text-sm font-bold text-brand-navy">Îl trimit după plată</span>
              <span className="block text-xs text-slate-600">primești un link pe email</span>
            </span>
          </button>
        </div>

        {varianta === "dupa" && (
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            După plată primești pe email un link unde trimiți articolul și pozele — sau ni le
            trimiți pe WhatsApp la <strong>{SITE.phone}</strong>. Cele 12 ore pornesc de când avem articolul.
          </p>
        )}

        {varianta === "scrieti" && (
          <div className="mt-4 space-y-4">
            <div>
              <label className={label}>Site-ul firmei *</label>
              <input value={f.siteUrl} onChange={(e) => set("siteUrl", e.target.value)} className={input} placeholder="firma.ro" />
            </div>
            <div>
              <p className={label}>Ce fel de articol?</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {TIPURI.map((t) => (
                  <label key={t.id} className={`cursor-pointer rounded-lg border-2 p-2.5 text-sm ${tip === t.id ? "border-brand-navy bg-blue-50/50" : "border-slate-200"}`}>
                    <input type="radio" name="tip" className="sr-only" checked={tip === t.id} onChange={() => setTip(t.id)} />
                    <span className="block font-semibold text-brand-navy">{t.nume}</span>
                    <span className="block text-xs text-slate-600">{t.desc}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className={label}>
                Cuvinte cheie <span className="font-normal text-slate-500">(opțional — pe ce vrei să te găsească în Google, separate prin virgulă)</span>
              </label>
              <input value={f.cuvinteCheie} onChange={(e) => set("cuvinteCheie", e.target.value)} className={input} placeholder="ex. creare site Botoșani, magazin online" />
              <p className="mt-1 text-xs text-slate-500">
                Scriem articolul în jurul lor și punem pe ele linkul site-ului tău. Dacă lași gol, le alegem noi și ți le arătăm.
              </p>
            </div>
            <div>
              <label className={label}>
                Ce vrei să transmită? <span className="font-normal text-slate-500">(opțional — o propoziție e de ajuns)</span>
              </label>
              <textarea rows={2} value={f.brief} onChange={(e) => set("brief", e.target.value)} className={input} placeholder="ex. am deschis un punct nou de lucru în Suceava" />
            </div>
            <div>
              <label className={label}>
                Linkurile dorite în articol <span className="font-normal text-slate-500">(opțional — recomandat 2–3, maximum 10, câte unul pe rând)</span>
              </label>
              <textarea
                rows={3}
                value={f.linkNotes}
                onChange={(e) => {
                  set("linkNotes", e.target.value);
                  setLinkuriAuto(false);
                }}
                className={`${input} ${linkuriAuto ? "border-emerald-400 bg-emerald-50/40" : ""}`}
                placeholder={"service auto Botoșani → https://firma.ro\nprogramare online → https://firma.ro/contact"}
              />
              {linkuriAuto && (
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  Am pus linkul site-ului tău pe aceste cuvinte cheie din articol. Ești de acord? Dacă nu, schimbă cuvintele sau adresele aici.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={genereaza}
              disabled={generez || generat >= 3}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-navy px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto"
            >
              {generez ? <Loader2 className="h-4 w-4 animate-spin" /> : generat ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              {generez ? "Citim site-ul și scriem articolul…" : generat ? `Scrie altă variantă (${3 - generat} rămase)` : "Scrie-mi articolul"}
            </button>
            {generat > 0 && (
              <p className="text-xs text-slate-500">
                Citește-l mai jos și modifică orice. Datele de contact de la final sunt luate de pe site — verifică-le.
              </p>
            )}
          </div>
        )}

        {wiz && varianta === "am" && (
          <div className="mt-5">
            <p className="text-sm font-semibold text-brand-navy">Cum ne dai articolul?</p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Cum ne dai articolul">
              {([
                { id: "fisier", titlu: "Fișier", sub: "Word sau .zip", Icon: Upload },
                { id: "link", titlu: "Link", sub: "Drive, Docs", Icon: LinkIcon },
                { id: "lipesc", titlu: "Lipesc textul", sub: "copiat", Icon: FileText },
              ] as const).map((o) => {
                const activ = sursa === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={activ}
                    onClick={() => setSursa(o.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-center transition-all duration-200 ${
                      activ ? "border-brand-red bg-red-50/50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${activ ? "bg-brand-red text-white" : "bg-slate-100 text-brand-navy"}`}>
                      <o.Icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-bold leading-tight text-brand-navy">{o.titlu}</span>
                    <span className="text-[11px] leading-tight text-slate-500">{o.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {varianta === "am" && (!wiz || sursa === "fisier") && (
          <label
            className={wiz
              ? `mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
                  importing ? "border-slate-300 bg-slate-50" : "border-brand-navy/30 bg-slate-50/60 hover:border-brand-red hover:bg-red-50/40"
                }`
              : `mt-4 flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed p-3 transition ${
                  importing ? "border-slate-300 bg-slate-50" : "border-brand-navy/40 bg-blue-50/40 hover:border-brand-navy hover:bg-blue-50"
                }`}
          >
            <input
              type="file"
              accept=".docx,.zip,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              disabled={importing || uploading}
              onChange={(e) => {
                const fi = e.target.files?.[0];
                if (fi) void importDocx(fi);
                e.target.value = "";
              }}
            />
            {wiz ? (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200">
                {importing ? <Loader2 className="h-5 w-5 animate-spin text-brand-red" /> : <Upload className="h-5 w-5 text-brand-red" />}
              </span>
            ) : importing ? <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-navy" /> : <Upload className="h-5 w-5 shrink-0 text-brand-navy" />}
            <span>
              <span className={`block font-semibold text-brand-navy ${wiz ? "text-base" : "text-sm"}`}>
                {importing ? "Citim documentul…" : wiz ? "Alege fișierul Word sau arhiva .zip" : "Ai articolul în Word sau într-o arhivă? Încarcă .docx sau .zip"}
              </span>
              <span className="block text-xs text-slate-600">Luăm din el textul, pozele și linkurile.</span>
            </span>
          </label>
        )}
        {varianta !== "dupa" && (!wiz || (varianta === "am" && sursa === "link")) && (
          <div className={wiz ? "mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4" : "mt-3 rounded-lg border border-slate-200 bg-white p-3"}>
            <p className="mb-2 text-sm font-semibold text-brand-navy">{wiz ? "Lipește linkul de Google Drive, Google Docs sau Dropbox" : "Ai articolul pe Google Drive, Google Docs sau Dropbox? Lipește linkul"}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                inputMode="url"
                value={linkImport}
                onChange={(e) => setLinkImport(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void importDinLink();
                  }
                }}
                placeholder="https://drive.google.com/…"
                className={input}
                disabled={importing}
              />
              <button
                type="button"
                onClick={() => void importDinLink()}
                disabled={importing || !linkImport.trim()}
                className={`shrink-0 bg-brand-navy px-5 text-sm font-semibold text-white disabled:opacity-50 ${wiz ? "rounded-full py-3" : "rounded-lg py-2"}`}
              >
                {importing ? "Citim…" : "Preia din link"}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">Fișierul trebuie distribuit „Oricine are linkul”. Merge un Word, un Google Doc sau un .zip cu articolul și pozele.</p>
          </div>
        )}
        <a
          href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Bună ziua! Vreau oferta de 500 lei și vă trimit articolul și pozele aici.${sursaWa ? ` ${sursaWa}` : ""}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={wiz ? "mt-3 flex items-center justify-center gap-2 text-sm text-emerald-800 hover:underline" : "mt-3 flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-3 hover:bg-green-100"}
        >
          {wiz ? (
            <><MessageCircle className="h-4 w-4 shrink-0" /><span>Nu reușești să încarci? <strong>Trimite-ne pe WhatsApp</strong></span></>
          ) : (<>
          <span className="text-xl" aria-hidden>💬</span>
          <span>
            <span className="block text-sm font-semibold text-green-800">Nu reușești să încarci? Trimite-ne totul pe WhatsApp</span>
            <span className="block text-xs text-green-700">Textul, pozele, documentul — la {SITE.phone}.</span>
          </span>
          </>)}
        </a>
        {notice && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{notice}</p>}

        {((varianta === "am" && (!wiz || sursa === "lipesc" || f.body.trim().length > 0)) || (varianta === "scrieti" && generat > 0)) && (
          <div className="mt-4 space-y-4">
            <div>
              <label className={label}>
                Titlu <span className="font-normal text-slate-500">(opțional — dacă nu-l ai, îl propunem noi)</span>
              </label>
              <input value={f.title} onChange={(e) => set("title", e.target.value)} className={input} />
            </div>
            <div>
              <label className={label}>Textul articolului *</label>
              <textarea
                rows={varianta === "scrieti" ? 16 : 10}
                value={f.body}
                onChange={(e) => set("body", e.target.value)}
                onPaste={(e) => prindeLinkuri(e.clipboardData.getData("text/html"))}
                className={input}
              />
              <p className="mt-1 text-xs text-slate-500">{f.body.length} caractere (minimum 100)</p>
            </div>
            {varianta === "am" && (
              <>
                <div>
                  <label className={label}>Site-ul firmei</label>
                  <input value={f.siteUrl} onChange={(e) => set("siteUrl", e.target.value)} className={input} placeholder="firma.ro" />
                </div>
                <div>
                  <label className={label}>
                    Linkurile dorite <span className="font-normal text-slate-500">(opțional — recomandat 2–3, maximum 10)</span>
                  </label>
                  <textarea rows={3} value={f.linkNotes} onChange={(e) => set("linkNotes", e.target.value)} className={input} placeholder={"service auto Botoșani → https://firma.ro\nprogramare online → https://firma.ro/contact"} />
                </div>
              </>
            )}
          </div>
        )}

        {varianta !== "dupa" && (
          <div id="sectiune-poze" className="mt-6 scroll-mt-24 border-t border-slate-100 pt-4">
            <p className={label}>Poze (maximum 5)</p>
            <p className="mb-2 text-xs text-slate-500">
              Logo, sediu, produs, echipă. N-ai poze la îndemână? Folosește o captură a site-ului tău.
            </p>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-brand-navy">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploading ? "Se încarcă..." : "Adaugă poze"}
                <input type="file" accept="image/*" multiple className="hidden" disabled={uploading || images.length >= 5} onChange={(e) => { void handleUpload(e.target.files); e.target.value = ""; }} />
              </label>
              <button
                type="button"
                onClick={capturaSite}
                disabled={captura || images.length >= 5}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-brand-navy disabled:opacity-50"
              >
                {captura ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                {captura ? "Facem captura…" : "Captură din site-ul meu"}
              </button>
            </div>
            {images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {images.map((img, i) => (
                  <div key={img.url} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-24 w-36 rounded-lg border border-slate-200 object-cover" />
                    <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} aria-label="Șterge poza" className="absolute -right-2 -top-2 rounded-full bg-white p-1 shadow ring-1 ring-slate-200 hover:text-red-600">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <section className={`rounded-xl border border-slate-200 bg-white p-4 sm:p-6 ${vizibil(3)} ${wiz ? "rounded-2xl shadow-sm" : ""}`}>
        <h2 className="font-serif text-lg font-bold text-brand-navy">{wiz ? "Publicarea" : "3. Publicarea"}</h2>
        {/* 30.11.2026 — pe telefon optiunile stau inchise (au deja alegerile
            recomandate), ca formularul sa nu mai aiba 7 ecrane. */}
        <button
          type="button"
          onClick={() => setOptiuniDeschise((v) => !v)}
          className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm text-slate-600 sm:hidden"
        >
          {optiuniDeschise ? "▴ Ascunde opțiunile" : "▾ Opțiuni de publicare (sunt deja alese cele recomandate, le poți lăsa așa)"}
        </button>
        <div className={optiuniDeschise ? "block" : "hidden sm:block"}>
        <RitmSelect value={ritm} onChange={setRitm} className="mt-3" />
        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={uniquePerSite} onChange={(e) => setUniquePerSite(e.target.checked)} className="mt-1" />
            <span className="text-slate-700">
              Publicați o variantă unică pe fiecare ziar (recomandat — fără conținut duplicat).
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={facebookOptIn} onChange={(e) => setFacebookOptIn(e.target.checked)} className="mt-1" />
            <span className="text-slate-700">Distribuiți articolul și pe paginile de Facebook asociate.</span>
          </label>
          {facebookOptIn && <FbBoostSelect value={fbBoostPaper} onChange={setFbBoostPaper} className="pt-2" />}
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={vitrinaOk} onChange={(e) => setVitrinaOk(e.target.checked)} className="mt-1" />
            <span className="text-slate-700">Sunt de acord ca articolul să apară și ca exemplu de campanie pe MediaExpres (site, Facebook, LinkedIn).</span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={linkuriSponsored} onChange={(e) => setLinkuriSponsored(e.target.checked)} className="mt-1" />
            <span className="text-slate-700">
              Vreau linkurile către site-ul meu marcate <code>rel=&quot;sponsored&quot;</code>.
              <span className="mt-1 block text-xs text-slate-500">
                Google recomandă ca linkurile din articolele plătite să poarte eticheta tehnică „sponsored”. Cititorii nu văd nicio diferență, iar linkul aduce vizitatori la fel. Dacă nu bifați, linkurile rămân normale (dofollow).
              </span>
            </span>
          </label>
        </div>
        </div>
      </section>

      <section className={`rounded-xl border border-slate-200 bg-white p-5 ${vizibil(3)} ${wiz ? "rounded-2xl shadow-sm" : ""}`}>
        <p className="font-semibold text-brand-navy">De unde ați aflat de noi? <span className="text-xs font-normal text-slate-500">(opțional)</span></p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {VARIANTE_AFLAT.map((v) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 has-[:checked]:border-brand-red has-[:checked]:bg-red-50">
              <input type="radio" name="aflat-de-la" value={v} checked={aflatDeLa === v} onChange={() => setAflatDeLa(v)} />
              {v}
            </label>
          ))}
        </div>
        <label className="mt-4 block text-sm text-slate-700">
          Cod de recomandare <span className="text-xs text-slate-500">(opțional — dacă v-a recomandat cineva și v-a dat un cod)</span>
          <input
            type="text"
            value={codPartener}
            onChange={(e) => {
              setCodPartener(e.target.value);
              setCodStare("");
            }}
            onBlur={(e) => verificaCod(e.target.value)}
            placeholder="ex. ion-popescu-a1b2"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:max-w-xs"
          />
          {codStare === "ok" && <span className="mt-1 block text-xs font-medium text-emerald-700">Cod valid ✓</span>}
          {codStare === "nu" && <span className="mt-1 block text-xs font-medium text-brand-red">Nu găsim acest cod. Verificați-l sau lăsați câmpul gol.</span>}
        </label>
      </section>

      {/* 30.11.2026 — resellerii (agentii care revand): raport fara numele nostru. */}
      <label className={`flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 ${vizibil(3)}`}>
        <input type="checkbox" checked={resellerFaraMarca} onChange={(e) => setResellerFaraMarca(e.target.checked)} className="mt-1" />
        <span>
          Comand pentru un client al meu (sunt agenție sau revând serviciul).
          <span className="mt-1 block text-xs text-slate-500">
            Primești, pe lângă raportul tău, un link de raport în timp real fără numele MediaExpres, pe care îl dai direct clientului.
          </span>
        </span>
      </label>

      {wiz && pasW < 3 && (
        <div className="sticky bottom-0 z-20 -mb-2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)] backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
          <div className="mr-16 flex gap-2.5 sm:mr-0">
            {pasW > 1 && (
              <button type="button" onClick={inapoi} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400">
                <ArrowLeft className="h-4 w-4" /> Înapoi
              </button>
            )}
            <button
              type="button"
              onClick={() => void continua()}
              disabled={generez || uploading || importing || captura}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-red px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-red/25 transition hover:bg-brand-red/90 active:scale-[0.99] disabled:opacity-60"
            >
              {generez ? (<><Loader2 className="h-5 w-5 animate-spin" /> Scriem articolul…</>)
                : pasW === 2 && varianta === "scrieti" && f.body.trim().length < 100 ? (<><Sparkles className="h-5 w-5" /> Scrie-mi articolul</>)
                : (<>Continuă <ArrowRight className="h-5 w-5" /></>)}
            </button>
          </div>
          <p className="mt-1.5 text-center text-xs text-slate-500">Nu plătești nimic acum · {price.toLocaleString("ro")} lei, preț final</p>
        </div>
      )}

      <div className={vizibil(3)}>
        <ContentDeclaration checked={contentDeclaration} onChange={setContentDeclaration} />
      </div>

      <FormError message={wiz && eroareLa ? null : error} className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" />
      {wiz && pasW === 3 && error === FARA_POZE_AVERTISMENT && (
        <button
          type="button"
          onClick={() => { mergiLa(2); setTimeout(() => document.getElementById("sectiune-poze")?.scrollIntoView({ behavior: "smooth", block: "start" }), 400); }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-brand-navy bg-white px-6 py-3 text-base font-bold text-brand-navy transition hover:bg-slate-50"
        >
          <Upload className="h-5 w-5" /> Adaugă poze
        </button>
      )}


      <div className={`${vizibil(3)} ${wiz ? "mr-16 sm:mr-0" : ""}`}>
        {wiz && (
          <button type="button" onClick={inapoi} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-navy">
            <ArrowLeft className="h-4 w-4" /> Înapoi
          </button>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={busy || uploading || importing || generez || captura}
          className={`w-full bg-brand-red px-8 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-brand-red/90 disabled:opacity-60 ${wiz ? "rounded-full shadow-brand-red/25 active:scale-[0.99]" : "rounded-lg"}`}
        >
          {busy
            ? "Se trimite..."
            : varianta !== "dupa" && images.length === 0 && faraPozeConfirmat
              ? "Trimite fără poze și alege plata"
              : "Trimite comanda și alege plata"}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          La pasul următor alegi: card, ordin de plată sau WhatsApp. {price.toLocaleString("ro")} lei, preț final.
        </p>
      </div>

      {wiz && (
        <p className="text-center text-sm text-slate-600">
          Te-ai blocat undeva?{" "}
          <a href={ajutorWa} target="_blank" rel="noopener noreferrer" onClick={() => pas("ajutor_whatsapp")} className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
            <MessageCircle className="h-4 w-4" /> Scrie-ne pe WhatsApp
          </a>
        </p>
      )}
    </div>
  );
}
