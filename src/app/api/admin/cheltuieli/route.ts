import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { scrieCheltuieli, cheltuieliPeLuni, cheltuieliPeCampanii, type RandCheltuiala } from "@/lib/cheltuieli-reclame";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 13.12.2026 — cheltuiala pe reclame. POST {randuri:[{zi,platforma,campanie,lei,clicuri,afisari}]}; GET = totaluri. */
function neautentificat(req: NextRequest) {
  return !getSession() && verifyExtensionKey(req);
}

export async function POST(req: NextRequest) {
  if (neautentificat(req)) return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { randuri?: RandCheltuiala[] } | null;
  if (!body?.randuri?.length) return NextResponse.json({ ok: false, error: "Lipsesc randuri" }, { status: 400 });
  const n = await scrieCheltuieli(body.randuri.slice(0, 2000));
  return NextResponse.json({ ok: true, scrise: n });
}

export async function GET(req: NextRequest) {
  if (neautentificat(req)) return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  return NextResponse.json({ ok: true, pe_luni: await cheltuieliPeLuni(), campanii_30_zile: await cheltuieliPeCampanii(30) });
}
