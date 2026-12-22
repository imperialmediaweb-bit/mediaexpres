import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { facturiStartco } from "@/lib/facturi-startco";

export const dynamic = "force-dynamic";

/*
  22.12.2026 (proprietarul: „trage tot în panoul nostru de admin… zilnic și calculezi… facturile, fără HAPPY")
  Facturile din StartCo, pe scurt, pentru tabelul de vânzări din admin-ul Rețelei.
  Doar citire. Cheia: RETEA_KEY (aceeași cu parola de admin a Rețelei), în Authorization: Bearer.
*/
function egal(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function GET(req: NextRequest) {
  const cheie = process.env.RETEA_KEY || "";
  const primit = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!cheie || !primit || !egal(primit, cheie)) {
    return NextResponse.json({ ok: false, error: "neautorizat" }, { status: 401 });
  }
  const toate = await facturiStartco();
  const facturi = toate
    .filter((f) => !(f as { proforma?: unknown }).proforma && f.status !== "Anulata")
    .map((f) => ({
      nr: f.number,
      data: (f.dateEmitted || "").slice(0, 10),
      client: f.client?.name || "",
      total: Number(f.total) || 0,
      moneda: String((f as { currency?: string }).currency || "RON"),
      incasata: f.status === "Incasata",
    }));
  return NextResponse.json({ ok: true, facturi });
}
