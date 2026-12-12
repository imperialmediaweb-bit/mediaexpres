import { sql } from "drizzle-orm";
import { db } from "@/db";
import { sendEmail, wrapEmail, escapeHtml as esc, ADMIN_EMAIL } from "@/lib/email";
import { SITE } from "@/data/site";
import { findPackageById } from "@/data/packages";

/**
 * 30.10.2026 — cine scrie emailul si telefonul in formularul de comanda si nu
 * termina. Proprietarul nu vrea sa sune pe nimeni: dupa o ora, clientul
 * primeste singur UN email „Comanda dumneavoastra va asteapta", cu linkul
 * inapoi la formular si WhatsApp-ul. Daca intre timp a venit o comanda sau o
 * plata pe acelasi email, nu pleaca nimic.
 *
 * Tabelul se creeaza singur (CREATE TABLE IF NOT EXISTS), un rand pe email.
 */

const WHATSAPP = "40741970247";

let gata: Promise<unknown> | null = null;
function asiguraTabel() {
  if (!gata) {
    gata = db.execute(sql`CREATE TABLE IF NOT EXISTS "comanda_inceputa" (
      "email" text PRIMARY KEY,
      "phone" text NOT NULL,
      "package_id" text,
      "created_at" timestamp NOT NULL DEFAULT now(),
      "reamintire_at" timestamp
    )`);
    gata.catch(() => (gata = null));
  }
  return gata;
}

export async function salveazaComandaInceputa(email: string, phone: string, packageId?: string) {
  await asiguraTabel();
  const e = email.trim().toLowerCase();
  // Daca a mai inceput o data si a primit deja emailul, nu-l mai primeste.
  await db.execute(sql`INSERT INTO "comanda_inceputa" ("email", "phone", "package_id")
    VALUES (${e}, ${phone}, ${packageId || null})
    ON CONFLICT ("email") DO UPDATE SET "phone" = EXCLUDED."phone", "package_id" = EXCLUDED."package_id"
    WHERE "comanda_inceputa"."reamintire_at" IS NULL`);
}

/** Rulat din cronul de la 5 minute (materiale-lipsa). Intoarce cate emailuri au plecat. */
export async function trimiteReamintiriComandaInceputa(): Promise<number> {
  await asiguraTabel();
  // Doar ultimele 2 zile: cine a inceput acum o saptamana nu mai primeste nimic.
  const r = await db.execute(sql`SELECT c."email", c."package_id" FROM "comanda_inceputa" c
    WHERE c."reamintire_at" IS NULL AND c."created_at" < now() - interval '1 hour' AND c."created_at" > now() - interval '2 days'
      AND NOT EXISTS (SELECT 1 FROM "order" o WHERE lower(o."email") = c."email" AND o."created_at" > c."created_at" - interval '1 day')
      AND NOT EXISTS (SELECT 1 FROM "order_submission" s WHERE lower(s."email") = c."email" AND s."created_at" > c."created_at" - interval '1 day')
    LIMIT 20`);
  type Rand = { email: string; package_id: string | null };
  const randuri = (r as unknown as { rows?: Rand[] }).rows ?? (r as unknown as Rand[]);

  let trimise = 0;
  for (const row of randuri) {
    // Marcam intai: un email care cade nu se repeta la fiecare 5 minute.
    await db.execute(sql`UPDATE "comanda_inceputa" SET "reamintire_at" = now() WHERE "email" = ${row.email}`);
    const pachet = row.package_id || "promo-50";
    const nume = findPackageById(pachet)?.name || "Oferta 50 de ziare";
    const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Bună ziua, aș dori să comand ${nume}. Email: ${row.email}`)}`;
    const link = `${SITE.url}/comanda/noua?pachet=${encodeURIComponent(pachet)}&email=${encodeURIComponent(row.email)}`;
    const linkCard = `${SITE.url}/api/checkout/card?pachet=${encodeURIComponent(pachet)}&email=${encodeURIComponent(row.email)}`;
    try {
      await sendEmail({
        to: row.email,
        // Răspunsul cu articolul și pozele ajunge direct la proprietar.
        replyTo: ADMIN_EMAIL,
        subject: "Comanda dumneavoastră vă așteaptă",
        html: wrapEmail(
          "Comanda dumneavoastră vă așteaptă",
          `<p>Bună ziua,</p>
          <p>Ați început o comandă pe MediaExpres (<strong>${esc(nume)}</strong>), dar nu a fost finalizată. Am păstrat-o pentru dumneavoastră.</p>
          <p style="margin:24px 0 10px;"><a href="${link}" style="background:#0f172a;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;">Finalizez comanda pe site</a></p>
          <p style="margin:0 0 10px;"><a href="${linkCard}" style="background:#b91c1c;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;">Plătesc acum cu cardul, trimit articolul după</a></p>
          <p style="margin:0 0 24px;"><a href="${wa}" style="background:#25D366;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;">Comand pe WhatsApp</a></p>
          <p><strong>Ce avem nevoie pentru publicare:</strong></p>
          <ul>
            <li>articolul (text sau Word); dacă nu îl aveți, îl scriem noi din site-ul firmei și vi-l arătăm înainte;</li>
            <li>3 poze (produse, sediu, echipă sau logo);</li>
            <li>până la 3 linkuri spre site, cu cuvintele pe care să le punem;</li>
            <li>datele firmei pentru factură (CUI).</li>
          </ul>
          <p><strong>Plata prin transfer bancar (OP):</strong><br/>
          Beneficiar: ${esc(SITE.billing.company)}<br/>
          IBAN: ${esc(SITE.billing.iban)} (${esc(SITE.billing.bank)})<br/>
          Suma: 500 lei<br/>
          La detalii plată: <strong>Promovare în 50 de ziare online</strong><br/>
          După plată, trimiteți-ne dovada pe WhatsApp sau ca răspuns la acest e-mail și pornim publicarea.</p>
          <p><strong>Ni le puteți trimite cum vă e mai ușor:</strong> pe site, pe WhatsApp la 0741 970 247 sau ca răspuns la acest e-mail, cu articolul și pozele atașate.</p>
          <p><strong>Cum publicăm:</strong> articolul apare în 50 de ziare online, rescris unic pentru fiecare, eșalonat (de la 12 ore până la 2 săptămâni, cum alegeți), plus o reclamă pe Facebook de 3 zile pe ziarul ales. Primiți un link unde vedeți în timp real fiecare articol publicat. Preț: 500 lei, cu cardul sau prin transfer bancar, cu proformă.</p>
          <p>Cu stimă,<br/>Echipa MediaExpres</p>`,
        ),
      });
      trimise++;
    } catch (e) {
      console.error("[comanda-inceputa]", row.email, e);
    }
  }
  return trimise;
}
