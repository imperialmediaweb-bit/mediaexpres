import { NextRequest, NextResponse } from "next/server";
import { POST as creeazaPlata } from "../route";

export const runtime = "nodejs";

/**
 * 12.12.2026 (owner: „să aibă și link spre Stripe… plătesc acum") — un link
 * simplu, de pus în e-mail: deschide direct plata cu cardul pentru pachet,
 * cu e-mailul clientului deja completat. Articolul îl trimite după plată
 * (același drum ca „Plătesc acum cu cardul, trimit articolul după").
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const packageId = (p.get("pachet") || "promo-50").slice(0, 64);
  const email = (p.get("email") || "").trim();
  const corp: Record<string, string> = { packageId, mode: "package" };
  if (/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) corp.email = email;
  const cerere = new NextRequest(new URL("/api/checkout", req.nextUrl.origin), {
    method: "POST",
    headers: { "content-type": "application/json", cookie: req.headers.get("cookie") || "", "user-agent": req.headers.get("user-agent") || "" },
    body: JSON.stringify(corp),
  });
  const r = await creeazaPlata(cerere);
  const j = (await r.json().catch(() => ({}))) as { url?: string };
  if (j.url) return NextResponse.redirect(j.url, 303);
  return NextResponse.redirect(new URL(`/comanda/noua?pachet=${encodeURIComponent(packageId)}`, req.nextUrl.origin), 303);
}
