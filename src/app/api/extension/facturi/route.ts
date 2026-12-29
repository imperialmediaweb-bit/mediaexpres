import { NextRequest, NextResponse } from "next/server";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { startcoFetch } from "@/lib/startco";
import { issueInvoiceForOrder } from "@/lib/invoicing";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { salveazaCuiClient } from "@/lib/cui-client";

export const dynamic = "force-dynamic";

/**
 * 16.11.2026 — facturile din StartCo, GET = doar citire (proprietarul: „vezi la facturi, totul").
 * Trece doar GET pe /developer/invoice (lista sau o factura), cu parametrii din adresa.
 *   GET /api/extension/facturi?cale=/developer/invoice&page=1   (x-api-key)
 */
export async function GET(req: NextRequest) {
  const neautorizat = verifyExtensionKey(req);
  if (neautorizat) return neautorizat;
  const sp = new URLSearchParams(req.nextUrl.searchParams);
  const cale = sp.get("cale") || "/developer/invoice";
  sp.delete("cale");
  if (!/^\/developer\/invoice(\/\d+)?$/.test(cale)) {
    return NextResponse.json({ ok: false, error: "cale nepermisa" }, { status: 400 });
  }
  const qs = sp.toString();
  try {
    const r = await startcoFetch<unknown>(`${cale}${qs ? `?${qs}` : ""}`, { method: "GET" });
    return NextResponse.json({ ok: true, date: r });
  } catch (e) {
    const err = e as { message?: string; code?: string; status?: number };
    return NextResponse.json({ ok: false, error: err.message, code: err.code, status: err.status });
  }
}

/**
 * 29.12.2026 (proprietarul: „fă-o și trimite") — factura unei plăți cu cardul
 * care n-a putut ieși automat pentru că lipsea CUI-ul. Merge DOAR pentru o plată
 * confirmată din `orders`; suma și e-mailul se iau de acolo, nu din cerere.
 *   POST /api/extension/facturi  { ref: "in_…", cui: "28558393", client?: "…", fara_email?: true }
 */
export async function POST(req: NextRequest) {
  const neautorizat = verifyExtensionKey(req);
  if (neautorizat) return neautorizat;
  const corp = (await req.json().catch(() => null)) as { ref?: string; cui?: string; client?: string; fara_email?: boolean } | null;
  const ref = (corp?.ref || "").trim();
  const cui = (corp?.cui || "").replace(/\D/g, "");
  if (!ref || cui.length < 2) return NextResponse.json({ ok: false, error: "dă ref și cui (se ține minte)" }, { status: 400 });
  try {
    const [o] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.stripeSessionId, ref), eq(orders.status, "paid")))
      .limit(1);
    if (!o) return NextResponse.json({ ok: false, error: "plata nu există sau nu e confirmată" }, { status: 404 });
    const suma = Number(o.amount || 0) / 100;

    // Contra dublurii: aceeași firmă, aceeași sumă, emisă de la data plății încoace.
    const deLa = new Date(o.createdAt).toISOString().slice(0, 10);
    const facturi = facturiDin(await startcoFetch<unknown>("/developer/invoice", { method: "GET" }));
    if (!facturi) return NextResponse.json({ ok: false, error: "nu pot citi lista facturilor, nu emit" }, { status: 502 });
    const dubla = facturi.find(
      (f) => f.client?.identifier === cui && Number(f.total) === suma && String(f.dateEmitted || "").slice(0, 10) >= deLa,
    );
    if (dubla) return NextResponse.json({ ok: false, error: `există deja factura ${dubla.number}` }, { status: 409 });

    // Ținut minte pentru reînnoirile lunare: facturile următoare ies singure.
    await salveazaCuiClient(o.email, cui);
    await issueInvoiceForOrder({
      // fara_email: factura se atașează de mână la alt mesaj, nu pleacă și mailul automat.
      email: corp?.fara_email ? "" : o.email,
      customerName: corp?.client || null,
      cui,
      address: null,
      city: null,
      phone: null,
      amount: suma,
      currency: o.currency || "ron",
      packageLabel: `${o.packageId} (reînnoire lunară)`,
      orderReference: ref,
    });
    return NextResponse.json({ ok: true, nota: "verifică lista facturilor" });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

type FacturaLista = { number?: number; total?: number; dateEmitted?: string; client?: { identifier?: string } };
/** Lista de facturi, oriunde ar sta în răspunsul StartCo. */
function facturiDin(x: unknown): FacturaLista[] | null {
  if (Array.isArray(x)) return x as FacturaLista[];
  if (x && typeof x === "object") {
    for (const v of Object.values(x)) {
      const r = v && typeof v === "object" ? facturiDin(v) : null;
      if (r) return r;
    }
  }
  return null;
}
