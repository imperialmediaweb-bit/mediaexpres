import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { RETEA_URL } from "@/lib/retea";

export const dynamic = "force-dynamic";

/** 14.12.2026 (owner: „și vocea") — vocea ElevenLabs a rețelei (/api/admin/voce-tts), prin cheia rețelei. Body: { text }. */
export async function POST(req: NextRequest) {
  if (!getSession() && verifyExtensionKey(req)) {
    return NextResponse.json({ ok: false, error: "Neautentificat" }, { status: 401 });
  }
  const key = process.env.RETEA_KEY;
  if (!key) return NextResponse.json({ ok: false, error: "RETEA_KEY lipsește" }, { status: 503 });
  const body = await req.text();
  const r = await fetch(`${RETEA_URL}/api/admin/voce-tts?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(90000),
  });
  const tip = r.headers.get("content-type") || "application/octet-stream";
  return new NextResponse(await r.arrayBuffer(), { status: r.status, headers: { "Content-Type": tip } });
}
