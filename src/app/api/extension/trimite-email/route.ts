import { NextRequest, NextResponse } from "next/server";
import { verifyExtensionKey } from "@/lib/extension-auth";
import { sendEmail, wrapEmail, escapeHtml, ADMIN_EMAIL } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 21.12.2026 (owner: „trimite de pe adresa domeniului"): un e-mail către un client,
 * de pe contact@mediaexpress.ro (Resend), cu răspunsurile pe ADMIN_EMAIL.
 * Folosit DOAR după ce proprietarul a văzut textul exact și a scris „da”.
 * Body: { to, subject, text } — textul simplu, paragrafele despărțite prin rând gol.
 */
export async function POST(req: NextRequest) {
  const eroare = verifyExtensionKey(req);
  if (eroare) return eroare;
  let b: { to?: string; subject?: string; text?: string };
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON invalid" }, { status: 400 });
  }
  const to = (b.to || "").trim();
  const subject = (b.subject || "").trim();
  const text = (b.text || "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) || !subject || text.length < 10) {
    return NextResponse.json({ ok: false, error: "to / subject / text lipsă" }, { status: 400 });
  }
  const html = wrapEmail(
    subject,
    text
      .split(/\n\s*\n/)
      .map((p) => `<p style="margin:0 0 14px 0;line-height:1.6;">${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
      .join(""),
  );
  const r = await sendEmail({ to, subject, html, text, replyTo: ADMIN_EMAIL });
  return NextResponse.json({ ok: true, rezultat: r });
}
