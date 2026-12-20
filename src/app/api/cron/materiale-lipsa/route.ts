import { cuReducere } from "@/lib/reseller";
import { sumaComenzii } from "@/lib/suma";
import { NextRequest, NextResponse } from "next/server";
import { cronAutorizat } from "@/lib/cron-auth";
import { and, eq, gt, isNull, isNotNull, lt, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderSubmissions } from "@/db/schema";
import { ensureOrderColumns } from "@/lib/ensure-columns";
import { signOrderToken } from "@/lib/order-token";
import {
  sendEmail,
  wrapEmail,
  kv,
  escapeHtml as esc,
  bankTransferEmailBox,
  ADMIN_EMAIL,
} from "@/lib/email";
import { SITE } from "@/data/site";
import { findPackageById } from "@/data/packages";
import { waLink } from "@/lib/whatsapp";
import { ruleazaPazaLinkuri } from "@/lib/ruleaza-paza";
import { ruleazaTermene } from "@/lib/termene-parteneri";
import { recupereazaAbonamente } from "@/lib/abonamente-comenzi";
import { trimiteReamintiriComandaInceputa } from "@/lib/comanda-inceputa";
import { pdfFacturaStartco } from "@/lib/invoicing";
import { linkProforma, numarProforma } from "@/lib/proforma";
import { trimitePushAdmin } from "@/lib/admin-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 07.09.2026 — clientul care a platit cu cardul si n-a trimis materialul.
 *
 * La card, Stripe ia banii primii, iar articolul se cere abia dupa — un al
 * doilea pas, dupa ce omul simte ca a terminat. Enache Toma a platit 500 de
 * lei si a inchis tabul; proprietarul a aflat abia uitandu-se in admin, ore
 * mai tarziu. La OP nu se intampla niciodata: acolo materialul vine inainte
 * de plata.
 *
 * Ruta asta trece la fiecare cateva minute peste platile confirmate care nu
 * au material si trimite:
 *   - dupa 10 MINUTE, catre client: linkul lui de trimitere, cu „dumneavoastra".
 *     Zece minute, nu o ora (decizia proprietarului): cine chiar completeaza
 *     formularul termina in intervalul asta, iar cine a inchis tabul primeste
 *     linkul cat inca tine minte ca a platit.
 *   - dupa 3 ZILE, catre proprietar: alerta cu telefonul clientului si linkul
 *     de admin, ca sa-l poata suna sau scrie pe WhatsApp.
 *
 * Fiecare pleaca O SINGURA data: momentul se scrie pe comanda
 * (material_reminder_at / material_alert_at), deci cronul poate rula oricat
 * de des fara sa deranjeze pe nimeni de doua ori.
 *
 * Apel: POST /api/cron/materiale-lipsa cu antetul `x-api-key: EXTENSION_API_KEY`,
 * din acelasi cron extern care ruleaza deja promo-announce. La 5 minute.
 */

const MINUTE = 60 * 1000;
const ZI = 24 * 60 * MINUTE;
const PRAG_REAMINTIRE = 10 * MINUTE;
const PRAG_ALERTA = 3 * ZI;

// Comenzile prin OP la care clientul a trimis materialul si a primit factura,
// dar n-a platit. Prima impingere dupa 2 zile (contabilitatea lor are nevoie
// de timp), a doua dupa inca 3, apoi ne oprim si te anuntam pe tine —
// mai mult de doua reamintiri automate devine sacaiala.
// 28.11.2026 (owner): la OP pleaca acum proforma; prima amintire dupa 3 ore,
// cat omul inca isi aminteste de comanda (plus notificare la admin, sa sune).
const PRAG_PLATA_1 = 3 * 60 * MINUTE;
const PRAG_PLATA_2 = 3 * ZI;
const MAX_REAMINTIRI_PLATA = 2;

/**
 * Nu atingem comenzile vechi.
 *
 * Prima rulare pe baza de test a trimis 50 de emailuri deodata: comenzi
 * abandonate cu luni in urma, toate deodata. In productie ar fi fost un val
 * de reamintiri catre oameni care au uitat de mult ca ne-au scris — cel mai
 * bun mod de a ajunge la „raportez ca spam" si de a strica si mai rau
 * reputatia domeniului, care si asa e pe o lista neagra.
 *
 * Reamintirile sunt pentru comenzile din ultimele 30 de zile. Restul sunt
 * treaba unui om, daca mai merita.
 */
const VECHIME_MAXIMA = 30 * ZI;
/**
 * 29.09.2026 — cronul extern nu mai rula de cel putin o saptamana, iar acum
 * porneste din server. Cu 30 de zile, prima trecere ar fi trimis reamintiri
 * si alerte pentru comenzi pe care proprietarul le-a rezolvat deja manual
 * (ex. pasarelu, 22.09). Reamintirea si alerta prind doar comenzile din
 * ultimele zile; ce e mai vechi e treaba unui om, din admin.
 */
const VECHIME_COMANDA = 2 * ZI;
const VECHIME_ALERTA = 5 * ZI;
const VECHIME_OP = 7 * ZI;

/** Comenzile platite, fara material, mai vechi decat pragul dat. */
async function faraMaterial(prag: number, campGol: "reminder" | "alert") {
  const inainteDe = new Date(Date.now() - prag);
  // Referintele pentru care materialul a ajuns deja la noi.
  const trimise = await db
    .select({ ref: orderSubmissions.stripeSessionId })
    .from(orderSubmissions);
  const refuri = trimise.map((t) => t.ref).filter(Boolean) as string[];

  const conditii = [
    eq(orders.status, "paid"),
    isNotNull(orders.stripeSessionId),
    isNull(orders.materialExternAt),
    lt(orders.createdAt, inainteDe),
    // Nu ne intoarcem in trecut: vezi VECHIME_MAXIMA.
    gt(orders.createdAt, new Date(Date.now() - (campGol === "reminder" ? VECHIME_COMANDA : VECHIME_ALERTA))),
    campGol === "reminder"
      ? isNull(orders.materialReminderAt)
      : isNull(orders.materialAlertAt),
  ];
  // La alerta ne intereseaza doar cei carora le-am trimis deja reamintirea:
  // daca n-a plecat nici aia, ceva e in neregula si nu escaladam pe orb.
  if (campGol === "alert") conditii.push(isNotNull(orders.materialReminderAt));
  if (refuri.length) conditii.push(notInArray(orders.stripeSessionId, refuri));

  return db
    .select({
      id: orders.id,
      email: orders.email,
      packageId: orders.packageId,
      amount: orders.amount,
      currency: orders.currency,
      sessionId: orders.stripeSessionId,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(and(...conditii))
    .limit(50);
}

export async function POST(req: NextRequest) {
  if (!cronAutorizat(req.headers)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }

  await ensureOrderColumns();

  let reamintiri = 0;
  let alerte = 0;
  const erori: string[] = [];

  // 29.09.2026 — abonamentele platite fara comanda primesc comanda intai,
  // ca reamintirea de mai jos sa le prinda chiar in trecerea asta.
  let abonamenteRecuperate = 0;
  try {
    abonamenteRecuperate = await recupereazaAbonamente();
  } catch (e) {
    erori.push(`abonamente: ${e instanceof Error ? e.message : e}`);
  }

  // ——— 1. Reamintirea catre client, la 10 minute ———
  for (const o of await faraMaterial(PRAG_REAMINTIRE, "reminder")) {
    if (!o.sessionId) continue;
    // Semnarea si trimiterea stau AMANDOUA in try: daca semnarea arunca (a
    // lipsit o data SESSION_SECRET), pana acum cadea toata bucla si nu mai
    // primea nimeni nimic. O comanda stricata nu are voie sa le opreasca pe
    // celelalte.
    try {
      const link = `${SITE.url}/articol/${signOrderToken({
        sessionId: o.sessionId,
        email: o.email,
        packageId: o.packageId,
      })}`;
      const prenume = o.email.split("@")[0].split(/[._-]/)[0];
      const numeFrumos = prenume.charAt(0).toUpperCase() + prenume.slice(1);

      await sendEmail({
        to: o.email,
        subject: "Mai avem nevoie de articolul dumneavoastră ca să publicăm",
        html: wrapEmail(
          "Mai avem nevoie de articol",
          `
      <p>Bună ziua, ${esc(numeFrumos)},</p>
      <p>Plata a fost confirmată, vă mulțumim. Ca să putem publica, mai avem nevoie de materialul dumneavoastră — durează două minute:</p>
      <p>Pe pagina de mai jos ne dați articolul, <strong>pozele</strong> (până la 3), adresa site-ului dumneavoastră și <strong>ziarul pe care doriți promovarea pe Facebook</strong> — 3 zile de promovare plătită a postării cu articolul dumneavoastră sunt incluse în preț.</p>
      <p style="margin:20px 0;">
        <a href="${link}" style="background:#c1121f;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:700;">Trimiteți articolul →</a>
      </p>
      <p><strong>Nu aveți articol scris?</strong> Îl scriem noi, e inclus în preț. Pe aceeași pagină ne dați site-ul și două-trei propoziții despre ce vreți să comunicați, iar noi vi-l trimitem spre citire înainte de publicare.</p>
      <p>De la primirea materialelor publicăm în <strong>maximum 12 ore lucrătoare</strong> pe toate cele 50 de ziare și revenim cu raportul care conține toate linkurile.</p>
      <p style="color:#64748b;font-size:13px;">Dacă vă e mai ușor, ne puteți trimite totul și pe WhatsApp, la <a href="${waLink(SITE.phone) || "#"}" style="color:#c1121f;">${esc(SITE.phone)}</a>.</p>
      <p style="margin-top:24px;">Cu stimă,<br/><strong>Echipa MediaExpres</strong></p>
    `,
        ),
      });
      await db
        .update(orders)
        .set({ materialReminderAt: new Date() })
        .where(eq(orders.id, o.id));
      reamintiri++;
    } catch (e) {
      erori.push(`reamintire ${o.email}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ——— 2. Alerta catre proprietar, la 3 zile ———
  for (const o of await faraMaterial(PRAG_ALERTA, "alert")) {
    const pkg = findPackageById(o.packageId);
    try {
      await sendEmail({
        to: ADMIN_EMAIL,
        replyTo: o.email,
        subject: `⚠️ Plătit de 3 zile, fără material — ${o.email}`,
        html: wrapEmail(
          "Comandă plătită fără material, de 3 zile",
          `
      <p>Clientul a plătit, a primit reamintirea automată și tot n-a trimis articolul. Merită un telefon sau un mesaj pe WhatsApp.</p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px;">
        ${kv("Email", o.email)}
        ${kv("Pachet", pkg?.name || o.packageId)}
        ${kv("Sumă", sumaComenzii(o.amount, o.currency, 2))}
        ${kv("Plătit la", o.createdAt.toLocaleString("ro-RO"))}
      </table>
      <p><a href="${SITE.url}/admin/materiale">Deschide Materiale în admin</a></p>
    `,
        ),
      });
      await db
        .update(orders)
        .set({ materialAlertAt: new Date() })
        .where(eq(orders.id, o.id));
      alerte++;
    } catch (e) {
      erori.push(`alerta ${o.email}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ——— 3. Comenzile prin OP care n-au fost platite ———
  //
  // Materialul a ajuns, factura a plecat, publicarea sta blocata pana la
  // incasare. Daca proprietarul a apasat deja „Confirma plata", comanda nu
  // mai e „pending_payment" si nu mai intra aici — reamintirea se opreste
  // singura, fara sa fie nevoie sa dezactiveze nimeni nimic.
  const acum = Date.now();
  const neplatite = await db
    .select({
      id: orderSubmissions.id,
      email: orderSubmissions.email,
      companyName: orderSubmissions.companyName,
      contactPhone: orderSubmissions.contactPhone,
      packageId: orderSubmissions.packageId,
      isCasino: orderSubmissions.isCasino,
      resellerDiscount: orderSubmissions.resellerDiscount,
      createdAt: orderSubmissions.createdAt,
      trimise: orderSubmissions.paymentRemindersSent,
      ultima: orderSubmissions.paymentReminderAt,
      facturaUrl: orderSubmissions.invoiceShareUrl,
      facturaNr: orderSubmissions.invoiceLabel,
      ref: orderSubmissions.stripeSessionId,
    })
    .from(orderSubmissions)
    .where(
      and(
        eq(orderSubmissions.status, "pending_payment"),
        eq(orderSubmissions.paymentMethod, "op"),
        lt(orderSubmissions.paymentRemindersSent, MAX_REAMINTIRI_PLATA + 1),
        // Nu ne intoarcem in trecut: vezi VECHIME_MAXIMA.
        gt(orderSubmissions.createdAt, new Date(Date.now() - VECHIME_OP)),
      ),
    )
    // Cel mult 20 pe rulare: chiar si in fereastra de 30 de zile, un val de
    // zeci de emailuri deodata arata a robot. Cronul ruleaza des; restul
    // pleaca la urmatoarea trecere.
    .limit(20);

  let reamintiriPlata = 0;
  let alertePlata = 0;

  // Amintirea de 3 ore nu pleaca noaptea (21:00–08:00, ora Romaniei).
  const oraRo = Number(new Date().toLocaleString("en-GB", { timeZone: "Europe/Bucharest", hour: "2-digit", hour12: false }));
  const noapte = oraRo >= 21 || oraRo < 8;

  for (const c of neplatite) {
    if (noapte) break;
    const dela = (c.ultima ?? c.createdAt).getTime();
    const prag = c.trimise === 0 ? PRAG_PLATA_1 : PRAG_PLATA_2;
    if (acum - dela < prag) continue;

    const pkg = findPackageById(c.packageId);
    const suma = cuReducere(pkg ? (c.isCasino && pkg.id === "promo-50" ? 1000 : pkg.price) : 500, c.resellerDiscount);

    try {
      if (c.trimise >= MAX_REAMINTIRI_PLATA) {
        // Doua reamintiri au plecat degeaba — mai departe e treaba unui om.
        await sendEmail({
          to: ADMIN_EMAIL,
          replyTo: c.email,
          subject: `⚠️ OP neîncasat după 2 reamintiri — ${c.companyName || c.email}`,
          html: wrapEmail(
            "Comandă prin OP, neîncasată",
            `
      <p>Materialul a ajuns, factura a plecat, clientul a primit două reamintiri automate și tot n-a plătit. Publicarea e blocată. Merită un telefon.</p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px;">
        ${kv("Firmă", c.companyName)}
        ${kv("Email", c.email)}
        ${kv("Telefon", c.contactPhone)}
        ${kv("Sumă", `${suma} lei`)}
        ${kv("Comandat la", c.createdAt.toLocaleString("ro-RO"))}
      </table>
      <p>${c.contactPhone ? `<a href="${waLink(c.contactPhone) || "#"}">Scrie-i pe WhatsApp</a> · ` : ""}<a href="${SITE.url}/admin/materiale/${c.id}">Deschide comanda</a></p>
    `,
          ),
        });
        alertePlata++;
      } else {
        const alDoilea = c.trimise === 1;
        // 23.11.2026 (owner): factura atasata si la reamintire, cu linkul ei.
        const pdf = c.facturaUrl ? await pdfFacturaStartco(c.facturaUrl) : null;
        const nrPf = numarProforma(c.id, c.createdAt);
        const linkPf = c.ref ? linkProforma(c.ref) : null;
        const detalii = c.facturaNr ? `Factura ${c.facturaNr}` : nrPf;
        await sendEmail({
          to: c.email,
          replyTo: ADMIN_EMAIL,
          attachments: pdf ? [{ filename: `Factura-${(c.facturaNr || "MediaExpres").replace(/\s+/g, "-")}.pdf`, path: pdf }] : undefined,
          subject: alDoilea
            ? "Comanda dumneavoastră așteaptă plata — nu am început încă publicarea"
            : "Am primit comanda — mai așteptăm doar plata ca să publicăm",
          html: wrapEmail(
            "Comanda așteaptă plata",
            `
      <p>Bună ziua${c.companyName ? `, ${esc(c.companyName)}` : ""},</p>
      <p>Am primit comanda dumneavoastră și v-am trimis ${c.facturaNr ? "factura" : "proforma"} pe email. <strong>Nu am început încă publicarea</strong>, fiindcă mai așteptăm plata.</p>
      ${!c.facturaNr && linkPf ? `<p style="margin:16px 0;"><a href="${linkPf}" style="background:#E4002B;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:600;">Vezi proforma ${nrPf}</a></p>` : ""}
      ${pdf ? `<p><strong>📎 ${esc(c.facturaNr ? `Factura ${c.facturaNr}` : "Factura")} e atașată din nou la acest e-mail, în format PDF.</strong>${c.facturaUrl ? ` O găsiți și online: <a href="${c.facturaUrl}">vezi factura</a>.` : ""}</p>` : c.facturaUrl ? `<p>Factura o găsiți aici: <a href="${c.facturaUrl}">vezi factura</a>.</p>` : ""}
      ${bankTransferEmailBox(`${suma} lei`, detalii)}
      <p><strong>Ați plătit deja?</strong> Trimiteți-ne o dovadă — o captură din aplicația băncii sau ordinul de plată din contul firmei — ca răspuns la acest email sau pe WhatsApp, și confirmăm pe loc.</p>
      <p>Imediat ce vedem încasarea, pornim tot: publicăm pe cele 50 de ziare în maximum 12 ore lucrătoare, pornim și campania de promovare pe Facebook a postării cu articolul dumneavoastră, și vă trimitem raportul cu toate linkurile.</p>
      <p style="color:#64748b;font-size:13px;">Dacă e ceva neclar cu ${c.facturaNr ? "factura" : "proforma"} sau vreți să plătiți altfel, scrieți-ne pe WhatsApp la <a href="${waLink(SITE.phone) || "#"}" style="color:#c1121f;">${esc(SITE.phone)}</a>.</p>
      <p style="margin-top:24px;">Cu stimă,<br/><strong>Echipa MediaExpres</strong></p>
    `,
          ),
        });
        reamintiriPlata++;
        if (!alDoilea) {
          await trimitePushAdmin(
            "☎️ OP neplătit de 3 ore",
            `${c.companyName || c.email} · ${c.contactPhone || ""} — sună-l`,
            `/admin/materiale/${c.id}`,
          ).catch(() => undefined);
        }
      }
      await db
        .update(orderSubmissions)
        .set({
          paymentRemindersSent: c.trimise + 1,
          paymentReminderAt: new Date(),
        })
        .where(eq(orderSubmissions.id, c.id));
    } catch (e) {
      erori.push(`plata ${c.email}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // 29.09.2026 — paza linkurilor la parteneri merge pe acelasi cron de 5
  // minute (lib/ruleaza-paza.ts), cateva plasari pe rand: n-a trebuit
  // configurat inca un apel extern.
  let pazaLinkuri: { verificate: number; probleme: number } | null = null;
  try {
    pazaLinkuri = await ruleazaPazaLinkuri();
  } catch (e) {
    erori.push(`paza linkuri: ${e instanceof Error ? e.message : e}`);
  }

  // Termenele partenerilor: reamintiri, expirari cu mutare automata,
  // suspendari incheiate (lib/termene-parteneri.ts).
  let termene: Awaited<ReturnType<typeof ruleazaTermene>> | null = null;
  try {
    termene = await ruleazaTermene();
  } catch (e) {
    erori.push(`termene parteneri: ${e instanceof Error ? e.message : e}`);
  }

  // Comenzile incepute si neterminate: un email dupa o ora (lib/comanda-inceputa.ts).
  let comenziIncepute = 0;
  try {
    comenziIncepute = await trimiteReamintiriComandaInceputa();
  } catch (e) {
    erori.push(`comenzi incepute: ${e instanceof Error ? e.message : e}`);
  }

  return NextResponse.json({
    ok: true,
    comenziIncepute,
    reamintiri,
    alerte,
    reamintiriPlata,
    alertePlata,
    pazaLinkuri,
    termene,
    abonamenteRecuperate,
    erori,
  });
}
