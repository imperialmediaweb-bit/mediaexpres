import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { emailFals } from "@/lib/comanda-falsa";
import { sendEmail, wrapEmail, kv, ADMIN_EMAIL } from "@/lib/email";
import { findPackageById } from "@/data/packages";
import { sursaDinCerere, etichetaSursa } from "@/lib/sursa";
import { creeazaLimita, ipDinCerere } from "@/lib/limita-ip";
import { salveazaComandaInceputa } from "@/lib/comanda-inceputa";
import { trimitePushAdmin } from "@/lib/admin-push";
import { linkSunaLead } from "@/lib/lead-suna";
import { legaClicDeComanda } from "@/lib/google-clic";

export const runtime = "nodejs";

/**
 * 28.10.2026 — din 23.10, ~24 de oameni veniti din reclama pe telefon au
 * deschis formularul de comanda si niciunul n-a trecut de primul camp (CUI-ul).
 * Plecau fara urma. Acum formularul cere intai emailul si telefonul, iar cand
 * sunt scrise, proprietarul primeste imediat un email cu ele — ca sa-l poata
 * suna chiar daca omul nu termina comanda.
 */

const depasit = creeazaLimita(5, 60 * 60_000);

// 11.12.2026 (owner: „de ce s-a trimis de două ori?") — omul care reîncarcă
// pagina sau revine din ofertă trimitea din nou alerta, la un minut distanță.
// O singură alertă pe aceeași adresă + telefon în 12 ore.
const alerteTrimise = new Map<string, number>();
const FEREASTRA_ALERTA_MS = 12 * 60 * 60_000;
function dejaAnuntat(cheie: string): boolean {
  const acum = Date.now();
  for (const [k, t] of alerteTrimise) if (acum - t > FEREASTRA_ALERTA_MS) alerteTrimise.delete(k);
  if (alerteTrimise.has(cheie)) return true;
  alerteTrimise.set(cheie, acum);
  return false;
}

const schema = z.object({
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(9).max(30),
  packageId: z.string().max(64).optional(),
});

export async function POST(req: NextRequest) {
  if (depasit(ipDinCerere(req))) return NextResponse.json({ ok: true });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success || parsed.data.phone.replace(/\D/g, "").length < 9) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const { email, phone, packageId } = parsed.data;
  if (emailFals(email)) return NextResponse.json({ ok: false, error: "Scrie o adresă de email reală." }, { status: 400 });
  // Pentru emailul automat de dupa o ora (lib/comanda-inceputa.ts).
  await legaClicDeComanda(req, email);
  await salveazaComandaInceputa(email, phone, packageId).catch((e) => console.error("[comanda/contact] salvare", e));
  if (dejaAnuntat(`${email.toLowerCase()}|${phone.replace(/\D/g, "")}`)) return NextResponse.json({ ok: true });
  const pachet = (packageId && findPackageById(packageId)?.name) || packageId || "—";
  await sendEmail({
    to: ADMIN_EMAIL,
    replyTo: email,
    subject: `[Început de comandă] ${phone} — ${email}`,
    html: wrapEmail(
      "Cineva a început o comandă",
      `<p>A scris emailul și telefonul în formularul de comandă. Dacă nu termină comanda într-o oră, primește automat un email de reamintire.</p>
      <table style="width:100%;border-collapse:collapse;">
        ${kv("Telefon", phone)}
        ${kv("Email", email)}
        ${kv("Pachet", pachet)}
        ${kv("De unde a venit", etichetaSursa(sursaDinCerere(req)))}
      </table>`,
    ),
  }).catch((e) => console.error("[comanda/contact]", e));
  // 28.11.2026 (owner): si notificare pe telefon, cu Suna / WhatsApp dintr-o
  // atingere — cine e sunat in primele minute termina comanda mai des.
  await trimitePushAdmin(
    "🛒 A început o comandă — sună-l acum",
    `${phone} · ${email} · ${etichetaSursa(sursaDinCerere(req))}`,
    linkSunaLead(phone, email),
  ).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
