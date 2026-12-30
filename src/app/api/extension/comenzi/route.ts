import { NextRequest, NextResponse } from "next/server";
import { desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderSubmissions } from "@/db/schema";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { etichetaSursa, paginaDeIntrare } from "@/lib/sursa";
import { findPackageById } from "@/data/packages";
import { ensureOrderColumns } from "@/lib/ensure-columns";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 13.11.2026 — comenzile, DOAR CITIRE, cu aceeasi cheie ca extensia
 * (X-Api-Key), ca asistentul sa poata raspunde „de unde au venit clientii?"
 * fara cookie de admin. Fara date de plata, fara adrese, fara telefoane.
 * ?zile=60 (max 365).
 */
export async function GET(req: NextRequest) {
  const eroare = verifyExtensionKey(req);
  if (eroare) return eroare;
  await ensureOrderColumns();
  // ?id=… — materialul unei comenzi (text, linkuri, poze), tot doar citire.
  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: "id invalid" }, { status: 400 });
    const [c] = await db
      .select({
        firma: orderSubmissions.companyName,
        stare: orderSubmissions.status,
        titlu: orderSubmissions.title,
        text: orderSubmissions.body,
        site: orderSubmissions.siteUrl,
        linkuri: orderSubmissions.linkNotes,
        poze: orderSubmissions.images,
        text_unic_pe_ziar: orderSubmissions.uniquePerSite,
        ritm: orderSubmissions.ritm,
        facebook: orderSubmissions.facebookOptIn,
        reclama_fb_pe: orderSubmissions.fbBoostPaper,
        ziare_alese: orderSubmissions.ziareAlese,
        cuvinte_cheie: orderSubmissions.keywords,
        descriere: orderSubmissions.metaDescription,
        linkuri_sponsored: orderSubmissions.linkuriSponsored,
        retea_id: orderSubmissions.reteaId,
        retea_eroare: orderSubmissions.reteaEroare,
      })
      .from(orderSubmissions)
      .where(eq(orderSubmissions.id, id))
      .limit(1);
    return NextResponse.json(c ? { ok: true, comanda: c } : { ok: false, error: "nu există" }, { status: c ? 200 : 404 });
  }
  const zile = Math.min(Math.max(parseInt(req.nextUrl.searchParams.get("zile") || "60", 10) || 60, 1), 365);
  const de = new Date(Date.now() - zile * 86400000);

  const materiale = await db
    .select({
      id: orderSubmissions.id,
      creat: orderSubmissions.createdAt,
      firma: orderSubmissions.companyName,
      email: orderSubmissions.email,
      pachet: orderSubmissions.packageId,
      plata: orderSubmissions.paymentMethod,
      stare: orderSubmissions.status,
      sursa: orderSubmissions.source,
    })
    .from(orderSubmissions)
    .where(gte(orderSubmissions.createdAt, de))
    .orderBy(desc(orderSubmissions.createdAt));

  const card = await db
    .select({
      id: orders.id,
      creat: orders.createdAt,
      email: orders.email,
      pachet: orders.packageId,
      suma: orders.amount,
      stare: orders.status,
      sursa: orders.source,
    })
    .from(orders)
    .where(gte(orders.createdAt, de))
    .orderBy(desc(orders.createdAt));

  const fmt = (s: string | null) => ({ sursa: etichetaSursa(s), a_intrat_pe: paginaDeIntrare(s) || null, sursa_bruta: s });
  return NextResponse.json({
    ok: true,
    zile,
    materiale: materiale.map((m) => ({ ...m, pachet: findPackageById(m.pachet || "")?.name || m.pachet, ...fmt(m.sursa) })),
    plati_card: card.map((c) => ({ ...c, suma_lei: Math.round(Number(c.suma || 0)) / 100, pachet: findPackageById(c.pachet || "")?.name || c.pachet, ...fmt(c.sursa) })),
  });
}
