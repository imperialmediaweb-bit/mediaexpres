import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { stergeAfiliatFaraActivitate } from "@/lib/afiliati";

export const runtime = "nodejs";

/**
 * 20.12.2026 — adminul șterge un partener de probă sau înscris din greșeală. Doar dacă
 * nu are nicio comandă adusă și niciun voucher: cu activitate, partenerul nu se șterge.
 */
export async function POST(req: NextRequest) {
  if (!getSession()) return NextResponse.json({ ok: false, error: "Neautorizat" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { afiliatId?: number };
  const r = await stergeAfiliatFaraActivitate(Number(b.afiliatId));
  if (!r.ok) return NextResponse.json({ ok: false, error: r.eroare }, { status: 400 });
  return NextResponse.json({ ok: true });
}
