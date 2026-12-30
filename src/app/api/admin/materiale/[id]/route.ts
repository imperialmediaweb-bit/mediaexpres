import { issueInvoiceForOrder } from "@/lib/invoicing";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { db } from "@/db";
import { orderSubmissions } from "@/db/schema";
import { trimiteAutomatInRetea, trimiteComandaInRetea } from "@/lib/retea";
import { sendCapiEvent } from "@/lib/meta-capi";
import { marcheazaPlatitDupaEmail } from "@/lib/google-clic";
import { findPackageById } from "@/data/packages";
import { sendEmail, wrapEmail, escapeHtml, ADMIN_EMAIL } from "@/lib/email";
import { raportUrl } from "@/lib/raport-link";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = getSession();
  // 01.12.2026 — si cu cheia asistentului (X-Api-Key), ca la celelalte rute de admin.
  if (!session && verifyExtensionKey(req)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }

  // Doua actiuni pe aceeasi ruta: confirmarea incasarii si publicarea.
  // Corpul e optional ca apelurile vechi (fara body = publish) sa mearga la fel.
  let action = "publish";
  let siteNou = "";
  let emailNou = "";
  let titluNou = "";
  try {
    const body = await req.json();
    if (body && typeof body.action === "string") action = body.action;
    if (body && typeof body.titlu === "string") titluNou = body.titlu.trim();
    if (body && typeof body.siteUrl === "string") siteNou = body.siteUrl.trim();
    if (body && typeof body.email === "string") emailNou = body.email.trim().toLowerCase();
  } catch {
    /* fara corp = publish, compatibil cu ce exista */
  }

  // 30.11.2026 — comanda de reseller: raport fara numele nostru pentru clientul lui.
  // 01.12.2026 (owner) — comanda anulata (factura stornata): nu mai pleaca
  // nicio amintire de plata, nu se publica nimic.
  if (action === "anuleaza") {
    const [updated] = await db
      .update(orderSubmissions)
      .set({ status: "cancelled" })
      .where(eq(orderSubmissions.id, params.id))
      .returning({ id: orderSubmissions.id });
    if (!updated) return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    return NextResponse.json({ ok: true, status: "cancelled" });
  }

  if (action === "reseller" || action === "reseller_off") {
    const [updated] = await db
      .update(orderSubmissions)
      .set({ resellerFaraMarca: action === "reseller" })
      .where(eq(orderSubmissions.id, params.id))
      .returning({ id: orderSubmissions.id });
    if (!updated) return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  // 02.12.2026 (owner) — linkurile comenzii: dofollow / sponsored, schimbat de
  // admin inainte de publicare; comanda se retrimite in retea cu marcajul nou.
  if (action === "dofollow" || action === "sponsored") {
    const [updated] = await db
      .update(orderSubmissions)
      .set({ linkuriSponsored: action === "sponsored" })
      .where(eq(orderSubmissions.id, params.id))
      .returning({ id: orderSubmissions.id, reteaId: orderSubmissions.reteaId });
    if (!updated) return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    const retea = updated.reteaId ? await trimiteComandaInRetea(params.id) : null;
    return NextResponse.json({ ok: true, linkuri: action, retea });
  }

  // 04.12.2026 (owner, ANIMUS Arena: „am scris adresa de email greșit") — adminul corectează
  // e-mailul comenzii; dacă e deja în rețea, se retrimite ca raportul să plece la adresa nouă.
  if (action === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNou)) {
      return NextResponse.json({ ok: false, error: "Adresă de e-mail invalidă" }, { status: 400 });
    }
    const [updated] = await db
      .update(orderSubmissions)
      .set({ email: emailNou })
      .where(eq(orderSubmissions.id, params.id))
      .returning({ id: orderSubmissions.id, reteaId: orderSubmissions.reteaId });
    if (!updated) return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    const retea = updated.reteaId ? await trimiteComandaInRetea(params.id) : null;
    return NextResponse.json({ ok: true, email: emailNou, retea });
  }

  // 30.12.2026 — titlul luat greșit din Word (rubrica în loc de titlu): adminul pune titlul adevărat;
  // rândul identic de la începutul textului se scoate, ca titlul să nu apară de două ori.
  if (action === "titlu") {
    if (titluNou.length < 5 || titluNou.length > 300) return NextResponse.json({ ok: false, error: "Titlu invalid" }, { status: 400 });
    const [c] = await db.select({ body: orderSubmissions.body }).from(orderSubmissions).where(eq(orderSubmissions.id, params.id)).limit(1);
    if (!c) return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    const randuri = c.body.trimStart().split("\n");
    const text = randuri[0].trim() === titluNou ? randuri.slice(1).join("\n").trimStart() : c.body;
    await db.update(orderSubmissions).set({ title: titluNou, body: text }).where(eq(orderSubmissions.id, params.id));
    return NextResponse.json({ ok: true, titlu: titluNou });
  }

  // 13.11.2026 — clientul fără site: adminul pune linkul lui (pagina de
  // Facebook, Google Maps…), ca rețeaua să poată primi comanda.
  if (action === "site") {
    if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(siteNou)) {
      return NextResponse.json({ ok: false, error: "Linkul trebuie să înceapă cu https://" }, { status: 400 });
    }
    const [updated] = await db
      .update(orderSubmissions)
      .set({ siteUrl: siteNou })
      .where(eq(orderSubmissions.id, params.id))
      .returning({ id: orderSubmissions.id });
    if (!updated) return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  if (action === "confirm_payment") {
    // Un al doilea click nu mai trimite emailul de confirmare a platii.
    const [inainte] = await db
      .select({ status: orderSubmissions.status })
      .from(orderSubmissions)
      .where(eq(orderSubmissions.id, params.id))
      .limit(1);
    const primaConfirmare = inainte?.status === "pending_payment";
    // "paid" exista doar intre pending_payment si published: banii au intrat,
    // articolul inca nu e pe site. Fara starea asta, adminul nu avea unde sa
    // noteze ca a verificat extrasul, iar publicarea unei comenzi neincasate
    // era la un singur click distanta.
    const [updated] = await db
      .update(orderSubmissions)
      .set({ status: "paid" })
      .where(eq(orderSubmissions.id, params.id))
      .returning({ id: orderSubmissions.id });
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
    }
    // 28.11.2026 (owner): la OP clientul a primit doar proforma; factura
    // StartCo se emite ACUM, incasata, si pleaca pe email. Comenzile vechi
    // care au deja factura (invoiceLabel) nu primesc a doua.
    if (primaConfirmare) {
      try {
        const [o] = await db
          .select()
          .from(orderSubmissions)
          .where(eq(orderSubmissions.id, params.id))
          .limit(1);
        const pk = o ? findPackageById(o.packageId) : undefined;
        if (o && pk && o.paymentMethod === "op" && !o.invoiceLabel && o.stripeSessionId) {
          await issueInvoiceForOrder({
            email: o.email,
            customerName: o.companyName,
            cui: o.companyCui || o.cui,
            address: o.companyAddress || o.billingAddress,
            phone: o.contactPhone,
            amount: pk.price,
            packageLabel: pk.name,
            orderReference: o.stripeSessionId,
            markPaid: true,
            mentions: `Achitat prin transfer bancar (OP). Ref: ${o.stripeSessionId}`,
          });
        }
      } catch (err) {
        console.error("[confirm_payment] factura dupa incasare:", err);
      }
    }
    // 04.10.2026 — banii au intrat: comanda pleaca in retea (lib/retea.ts).
    await trimiteAutomatInRetea(params.id, "plata OP confirmata");
    // 13.11.2026 — Purchase si pentru OP (Conversions API). Pana azi Meta vedea
    // doar platile cu cardul (3 din 14 comenzi in 30 de zile), deci reclamele
    // optimizate pe vanzari invatau din prea putine comenzi. event_id = "op_<id>":
    // o a doua confirmare a aceleiasi comenzi e deduplicata de Meta.
    try {
      const [c] = await db
        .select({
          email: orderSubmissions.email,
          phone: orderSubmissions.contactPhone,
          packageId: orderSubmissions.packageId,
        })
        .from(orderSubmissions)
        .where(eq(orderSubmissions.id, params.id))
        .limit(1);
      const pachet = c ? findPackageById(c.packageId) : undefined;
      if (c && pachet) {
        await sendCapiEvent({
          eventName: "Purchase",
          eventId: `op_${params.id}`,
          eventSourceUrl: "https://mediaexpress.ro/comanda",
          value: pachet.price,
          currency: "RON",
          user: { email: c.email || undefined, phone: c.phone || undefined },
          customData: { content_name: c.packageId, content_category: "package", payment: "op" },
        });
      }
      // 12.12.2026 — si la Google Ads, daca omul a venit din reclama Google (lib/google-clic.ts).
      if (c && pachet) await marcheazaPlatitDupaEmail(c.email, pachet.price);
    } catch (err) {
      console.error("[confirm_payment] capi purchase:", err);
    }
    // 23.11.2026 (owner): clientul afla pe loc ca plata a ajuns si ca pornim.
    try {
      const [c] = await db
        .select({ email: orderSubmissions.email, firma: orderSubmissions.companyName, factura: orderSubmissions.invoiceLabel })
        .from(orderSubmissions)
        .where(eq(orderSubmissions.id, params.id))
        .limit(1);
      if (c?.email && primaConfirmare) {
        const link = raportUrl(params.id);
        await sendEmail({
          to: c.email,
          replyTo: ADMIN_EMAIL,
          subject: "Am primit plata — pornim publicarea articolului dumneavoastră",
          html: wrapEmail(
            "Plata a fost confirmată",
            `
      <p>Bună ziua${c.firma ? `, ${escapeHtml(c.firma)}` : ""},</p>
      <p>Am primit plata${c.factura ? ` pentru factura <strong>${escapeHtml(c.factura)}</strong>` : ""}. Vă mulțumim!</p>
      <p><strong>Pornim campania în maximum 12 ore lucrătoare</strong> (sau după programarea aleasă, dacă ați cerut publicare eșalonată): articolul apare pe cele 50 de ziare, iar promovarea pe Facebook pornește odată cu el.</p>
      <p><strong>Urmăriți totul în timp real:</strong> <a href="${link}">${link}</a><br/><span style="color:#64748b;font-size:13px;">Aici apare fiecare ziar, cu data, ora și linkul articolului. La final primiți și e-mailul de încheiere.</span></p>
      <p style="margin-top:24px;">Cu stimă,<br/><strong>Echipa MediaExpres</strong></p>
    `,
          ),
        });
      }
    } catch (err) {
      console.error("[confirm_payment] email client:", err);
    }
    return NextResponse.json({ ok: true });
  }

  if (action !== "publish") {
    return NextResponse.json({ ok: false, error: "Acțiune necunoscută" }, { status: 400 });
  }

  // Gardul de pe server, nu doar din UI: o comanda OP neconfirmata nu se
  // poate publica nici cu un fetch scris de mana.
  const [row] = await db
    .select({ status: orderSubmissions.status, paymentMethod: orderSubmissions.paymentMethod })
    .from(orderSubmissions)
    .where(eq(orderSubmissions.id, params.id))
    .limit(1);
  if (!row) {
    return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
  }
  if (row.status === "pending_payment") {
    return NextResponse.json(
      { ok: false, error: "Comanda nu e încasată. Confirmă întâi plata (după ce o vezi în extras)." },
      { status: 409 },
    );
  }

  const [updated] = await db
    .update(orderSubmissions)
    .set({ status: "published", publishedAt: new Date() })
    .where(eq(orderSubmissions.id, params.id))
    .returning({ id: orderSubmissions.id });
  if (!updated) {
    return NextResponse.json({ ok: false, error: "Nu există" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
