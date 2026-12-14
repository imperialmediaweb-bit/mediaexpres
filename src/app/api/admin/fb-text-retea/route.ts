import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { RETEA_URL } from "@/lib/retea";

export const dynamic = "force-dynamic";

/**
 * 14.12.2026 (owner: „scoate din text «sponsorizat»"): citește / înlocuiește textul
 * unei postări de pe paginile rețelei, prin /api/admin/fb-text-postare din Rețeaua Expres.
 * GET ?post=<pagina>_<postare> → textul; POST ?post=…&text=… → îl înlocuiește.
 */
async function trece(req: NextRequest, metoda: "GET" | "POST") {
  if (!getSession() && verifyExtensionKey(req)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }
  const key = process.env.RETEA_KEY;
  if (!key) return NextResponse.json({ ok: false, error: "RETEA_KEY lipsește" }, { status: 503 });
  const q = req.nextUrl.searchParams;
  const post = (q.get("post") || "").trim();
  if (!/^\d+_\d+$/.test(post)) return NextResponse.json({ ok: false, error: "post=<pagina>_<postare>" }, { status: 400 });
  const p = new URLSearchParams({ key, post });
  if (metoda === "POST") p.set("text", q.get("text") || "");
  if (q.get("video") === "1") p.set("video", "1");
  const r = await fetch(`${RETEA_URL}/api/admin/fb-text-postare?${p}`, { method: metoda, cache: "no-store", signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
  return NextResponse.json(j, { status: r.status });
}

export async function GET(req: NextRequest) {
  return trece(req, "GET");
}
export async function POST(req: NextRequest) {
  return trece(req, "POST");
}
