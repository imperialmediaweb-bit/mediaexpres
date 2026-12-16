import { NextRequest, NextResponse } from "next/server";
import { unzipSync } from "fflate";
import { citesteDocx, linkuriCaNote, type DocxContinut } from "@/lib/docx";
import { getCloudinaryConfig, signUploadParams } from "@/lib/cloudinary";
import { verifyOrderToken } from "@/lib/order-token";
import { MAX_UPLOAD_BYTES } from "@/lib/upload-client";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Un .docx cu trei poze de telefon trece usor de 10MB. */
const MAX_DOCX_BYTES = 30 * 1024 * 1024;
const MAX_IMAGES = 5;
const MAX_ZIP_FISIERE = 60;

const MIME_POZA: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  heic: "image/heic", heif: "image/heif", gif: "image/gif",
};


/**
 * Clientul urca documentul Word asa cum l-a scris — cu poze si cu linkuri pe
 * cuvinte — iar noi scoatem textul, urcam pozele pe Cloudinary si scriem
 * linkurile ca „ancoră → adresă". Vezi lib/docx.ts pentru motiv.
 *
 * Fara autentificare: e pe formularele publice de comanda, la fel ca
 * semnarea upload-ului. Tokenul de comanda, cand exista, alege doar
 * folderul din Cloudinary (pozele raman grupate pe comanda).
 */
/**
 * 10.12.2026 — clientii trimit articolul in tot felul de forme: link de
 * Google Drive / Docs, arhiva .zip cu Word si poze, Dropbox. Le transformam
 * pe toate in acelasi rezultat ca la .docx: text, poze pe Cloudinary, linkuri.
 */
function linkDescarcare(raw: string): { url: string } | { dosar: string } | { eroare: string } {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return { eroare: "Linkul nu pare corect. Copiază-l din nou din Drive / Dropbox." };
  }
  const h = u.hostname.replace(/^www\./, "");
  if (h === "docs.google.com") {
    const m = u.pathname.match(/\/document\/d\/([\w-]+)/);
    if (m) return { url: `https://docs.google.com/document/d/${m[1]}/export?format=docx` };
    return { eroare: "Pentru Google Docs folosește linkul documentului (docs.google.com/document/…)." };
  }
  if (h === "drive.google.com") {
    const dosar = u.pathname.match(/\/folders\/([\w-]+)/)?.[1];
    if (dosar) return { dosar };
    const id = u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] || u.searchParams.get("id");
    if (id) return { url: `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t` };
    return { eroare: "Nu am recunoscut linkul de Drive. Trimite linkul fișierului (drive.google.com/file/d/…)." };
  }
  if (h === "dropbox.com" || h.endsWith(".dropbox.com")) {
    u.searchParams.set("dl", "1");
    return { url: u.toString() };
  }
  if (u.protocol === "https:" && /\.(docx|zip)$/i.test(u.pathname)) return { url: u.toString() };
  return { eroare: "Merg linkurile de Google Drive, Google Docs, Dropbox sau un link direct către un .docx / .zip." };
}

function extensie(nume: string): string {
  return (nume.split(".").pop() || "").toLowerCase();
}

/** .docx si .zip sunt amandoua arhive; .docx are word/document.xml. */
function citesteArhiva(date: Uint8Array): DocxContinut & { dinZip: boolean } {
  let fisiere: Record<string, Uint8Array>;
  try {
    fisiere = unzipSync(date);
  } catch {
    throw new Error("Fișierul nu se poate deschide. Trimite un .docx sau un .zip.");
  }
  if (fisiere["word/document.xml"]) return { ...citesteDocx(date), dinZip: false };
  return dinFisiere(fisiere);
}

/** Acelasi lucru pentru un .zip si pentru un dosar de Drive: Word/txt + poze. */
function dinFisiere(fisiere: Record<string, Uint8Array>): DocxContinut & { dinZip: boolean } {
  const nume = Object.keys(fisiere)
    .filter((n) => !n.startsWith("__MACOSX/") && !/(^|\/)\./.test(n) && !n.endsWith("/"))
    .slice(0, MAX_ZIP_FISIERE);
  let rezultat: DocxContinut = { title: "", body: "", links: [], images: [] };
  const word = nume.find((n) => extensie(n) === "docx");
  if (word) rezultat = citesteDocx(fisiere[word]);
  if (!rezultat.body) {
    const txt = nume.find((n) => extensie(n) === "txt");
    if (txt) {
      const text = new TextDecoder("utf-8").decode(fisiere[txt]).replace(/\r\n/g, "\n").trim();
      const [prim, ...rest] = text.split(/\n+/);
      rezultat = { ...rezultat, title: rezultat.title || (prim || "").slice(0, 200), body: rest.join("\n\n").trim() || text };
    }
  }
  const poze = nume
    .filter((n) => MIME_POZA[extensie(n)])
    .map((n) => ({ name: n.split("/").pop() || n, mime: MIME_POZA[extensie(n)], data: fisiere[n] }));
  rezultat = { ...rezultat, images: [...rezultat.images, ...poze] };
  if (!word && !rezultat.body && !poze.length) {
    throw new Error("Nu am găsit niciun document Word (.docx), text (.txt) sau poze.");
  }
  return { ...rezultat, dinZip: true };
}


/**
 * 16.12.2026 — clientii trimit link de dosar Drive. Dosarul PUBLIC („Oricine
 * are linkul") se citeste din vederea lui incorporata: luam Word-ul (sau Google
 * Docs-ul) si primele poze; subdosarele nu.
 */
const MESAJ_DOSAR_PRIVAT =
  "Dosarul din Google Drive nu este public, așa că nu îl putem deschide. În Drive: clic dreapta pe dosar → Distribuie → la „Acces general” alegeți „Oricine are linkul” → Copiați linkul și puneți-l din nou aici.";

async function citesteDosar(id: string): Promise<DocxContinut & { dinZip: boolean }> {
  const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}`, {
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(MESAJ_DOSAR_PRIVAT);
  const html = await r.text();
  const intrari: { url: string; nume: string }[] = [];
  const re = /<a href="([^"]+)"[^>]*>[\s\S]*?flip-entry-title">([^<]*)</g;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    intrari.push({ url: m[1].replace(/&amp;/g, "&"), nume: m[2].trim().replace(/&amp;/g, "&") });
  }
  if (!intrari.length) {
    throw new Error("Dosarul din Drive e gol sau nu e public. Verificați să fie distribuit „Oricine are linkul” și să conțină articolul și pozele (nu în subdosare).");
  }
  const fisiere: Record<string, Uint8Array> = {};
  let poze = 0;
  let word = false;
  let total = 0;
  for (const { url, nume } of intrari) {
    const doc = url.match(/docs\.google\.com\/document\/d\/([\w-]+)/)?.[1];
    const fis = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
    const ext = extensie(nume);
    let adresa = "";
    let numeFisier = nume;
    if (doc && !word) {
      adresa = `https://docs.google.com/document/d/${doc}/export?format=docx`;
      numeFisier = `${nume || "articol"}.docx`;
      word = true;
    } else if (fis && (ext === "docx" || ext === "txt") && !word) {
      adresa = `https://drive.usercontent.google.com/download?id=${fis}&export=download&confirm=t`;
      word = true;
    } else if (fis && MIME_POZA[ext] && poze < MAX_IMAGES) {
      adresa = `https://drive.usercontent.google.com/download?id=${fis}&export=download&confirm=t`;
      poze++;
    }
    if (!adresa) continue;
    try {
      const f = await fetch(adresa, { redirect: "follow", signal: AbortSignal.timeout(25000) });
      const tip = f.headers.get("content-type") || "";
      if (!f.ok || tip.includes("text/html")) continue;
      const date = new Uint8Array(await f.arrayBuffer());
      total += date.byteLength;
      if (total > MAX_DOCX_BYTES * 2) break;
      fisiere[numeFisier] = date;
    } catch (e) {
      console.error("[docx] dosar Drive:", e);
    }
  }
  if (!Object.keys(fisiere).length) throw new Error(MESAJ_DOSAR_PRIVAT);
  return dinFisiere(fisiere);
}

async function descarca(url: string): Promise<Uint8Array> {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error("Nu am putut descărca fișierul. Verifică să fie distribuit „Oricine are linkul”.");
  const tip = r.headers.get("content-type") || "";
  const lung = Number(r.headers.get("content-length") || 0);
  if (lung > MAX_DOCX_BYTES) throw new Error("Fișierul e peste 30MB. Urcă pozele separat.");
  const date = new Uint8Array(await r.arrayBuffer());
  if (date.byteLength > MAX_DOCX_BYTES) throw new Error("Fișierul e peste 30MB. Urcă pozele separat.");
  // Fisierele private intorc pagina de login Google (HTML), nu fisierul.
  if (tip.includes("text/html") || !(date[0] === 0x50 && date[1] === 0x4b)) {
    throw new Error("Fișierul nu e public. În Drive: Distribuie → „Oricine are linkul” → Copiază linkul, apoi încearcă din nou.");
  }
  return date;
}

export async function POST(req: NextRequest) {
  const cfg = getCloudinaryConfig();
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Nu am primit fișierul." }, { status: 400 });
  }
  const file = form.get("file");
  const link = form.get("url");

  let continut: DocxContinut;
  try {
    if (typeof link === "string" && link.trim()) {
      const d = linkDescarcare(link);
      if ("eroare" in d) return NextResponse.json({ ok: false, error: d.eroare }, { status: 400 });
      continut = "dosar" in d ? await citesteDosar(d.dosar) : citesteArhiva(await descarca(d.url));
    } else {
      if (!(file instanceof File)) {
        return NextResponse.json({ ok: false, error: "Nu am primit fișierul." }, { status: 400 });
      }
      if (!/\.(docx|zip)$/i.test(file.name)) {
        return NextResponse.json(
          { ok: false, error: "Încarcă un document Word (.docx) sau o arhivă .zip cu articolul și pozele. Un .doc vechi se salvează din Word ca .docx." },
          { status: 400 },
        );
      }
      if (file.size > MAX_DOCX_BYTES) {
        return NextResponse.json(
          { ok: false, error: `Fișierul are ${(file.size / 1024 / 1024).toFixed(0)}MB, peste limita de 30MB. Scoate pozele mari din el și urcă-le separat.` },
          { status: 400 },
        );
      }
      continut = citesteArhiva(new Uint8Array(await file.arrayBuffer()));
    }
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Nu am putut citi documentul." },
      { status: 400 },
    );
  }

  // 10.12.2026 — clientii pun in document linkuri de Drive spre poze
  // („link poza casă aici → drive.google.com/file/d/…"). Le descarcam ca poze
  // si le scoatem din linkurile articolului.
  const linkuriRamase: typeof continut.links = [];
  let dinDrive = 0;
  for (const l of continut.links) {
    const id = l.url.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
    if (!id || dinDrive >= MAX_IMAGES) {
      linkuriRamase.push(l);
      continue;
    }
    try {
      const r = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, {
        redirect: "follow",
        signal: AbortSignal.timeout(20000),
      });
      const tip = (r.headers.get("content-type") || "").split(";")[0].trim();
      if (r.ok && tip.startsWith("image/")) {
        const data = new Uint8Array(await r.arrayBuffer());
        continut.images.push({ name: `drive-${id}.${tip.split("/")[1] || "jpg"}`, mime: tip, data });
        dinDrive++;
        continue;
      }
    } catch (e) {
      console.error("[docx] poza din Drive:", e);
    }
    linkuriRamase.push(l);
  }
  continut.links = linkuriRamase;

  const tokenRaw = form.get("token");
  const order = typeof tokenRaw === "string" && tokenRaw ? verifyOrderToken(tokenRaw) : null;

  const images: { url: string; publicId: string; name: string }[] = [];
  let pozePreaMari = 0;
  let pozeNeurcate = 0;
  if (cfg && continut.images.length) {
    const folder = order
      ? `${cfg.uploadFolder}/comenzi/${order.sessionId}`
      : `${cfg.uploadFolder}/op`;
    for (const img of continut.images) {
      if (images.length >= MAX_IMAGES) break;
      if (img.data.byteLength > MAX_UPLOAD_BYTES) {
        pozePreaMari++;
        continue;
      }
      const timestamp = Math.floor(Date.now() / 1000);
      const signed = signUploadParams({ timestamp, folder });
      if (!signed) break;
      const fd = new FormData();
      // Copie intr-un ArrayBuffer propriu: tipurile Blob nu accepta un
      // Uint8Array care ar putea sta pe un SharedArrayBuffer.
      const copie = new Uint8Array(img.data.byteLength);
      copie.set(img.data);
      fd.append("file", new Blob([copie.buffer], { type: img.mime }), img.name);
      fd.append("api_key", signed.api_key);
      fd.append("timestamp", String(timestamp));
      fd.append("folder", folder);
      fd.append("signature", signed.signature);
      try {
        const up = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, {
          method: "POST",
          body: fd,
          signal: AbortSignal.timeout(25000),
        });
        const j = (await up.json()) as { secure_url?: string; public_id?: string; error?: { message?: string } };
        if (up.ok && j.secure_url) {
          images.push({ url: j.secure_url, publicId: j.public_id || "", name: img.name });
        } else {
          pozeNeurcate++;
          console.error("[docx] cloudinary:", j.error?.message);
        }
      } catch (e) {
        pozeNeurcate++;
        console.error("[docx] cloudinary:", e);
      }
    }
  }

  return NextResponse.json({
    ok: true,
    title: continut.title,
    body: continut.body,
    linkNotes: linkuriCaNote(continut.links),
    images,
    pozeInDocument: continut.images.length,
    pozePreaMari,
    pozeNeurcate,
  });
}
