import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { afiliatDupaToken, comenziAfiliat, comisionPrimulClient, rezervaCredit } from "@/lib/afiliati";
import { findPackageById } from "@/data/packages";
import { sendEmail, wrapEmail, kv, escapeHtml as esc, ADMIN_EMAIL } from "@/lib/email";
import { SITE } from "@/data/site";

export const runtime = "nodejs";

const schema = z.object({
  token: z.string().min(10).max(80),
  suma: z.number().int().min(1).max(100000),
});

/**
 * 20.12.2026 (owner: „creditul să poată fi folosit… pentru campanii, dacă vrea;
 * dacă nu, să-l scoată") — partenerul își folosește câștigul ca reducere la o
 * comandă a lui, în loc să aștepte voucherul sau plata pe factură. Fără prag:
 * orice sumă adunată din comenzi plătite, cel mult prețul unei comenzi.
 *
 * Suma se scade pe loc din ce are de primit (nu poate fi folosită de două ori),
 * iar adminul primește un email: comanda partenerului se plătește cu diferența.
 */
export async function POST(req: NextRequest) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false, error: "Date invalide" }, { status: 400 });
  const a = await afiliatDupaToken(p.data.token);
  if (!a) return NextResponse.json({ ok: false, error: "Cont inexistent" }, { status: 404 });

  const pret = findPackageById("promo-50")?.price ?? 500;
  const suma = p.data.suma;
  if (suma > pret) {
    return NextResponse.json({ ok: false, error: `Puteți folosi cel mult ${pret} de lei la o comandă.` }, { status: 400 });
  }
  const castigat = (await comenziAfiliat(a.cod, comisionPrimulClient(a))).reduce((s, c) => s + c.comision, 0);
  const r = await rezervaCredit(a.id, suma, castigat);
  if (!r.ok) {
    return NextResponse.json(
      { ok: false, error: `Aveți disponibili ${r.disponibil} lei. Alegeți o sumă cel mult egală cu aceasta.` },
      { status: 400 },
    );
  }
  const dePlata = Math.max(0, pret - suma);
  const linkComanda = `${SITE.url}/comanda/noua?pachet=promo-50&email=${encodeURIComponent(a.email)}`;

  await Promise.all([
    sendEmail({
      to: ADMIN_EMAIL,
      replyTo: a.email,
      subject: `Partener: ${a.nume} folosește ${suma} lei din câștig la o comandă`,
      html: wrapEmail(
        "Credit de partener folosit la o comandă",
        `<p>Partenerul a ales să folosească o parte din câștig ca reducere la o comandă a lui. Suma a fost deja scăzută din ce are de primit.</p>
        <table style="width:100%;border-collapse:collapse;margin:12px 0;">
          ${kv("Partener", a.nume)}${kv("Email", a.email)}${kv("Telefon", a.telefon)}
          ${kv("Credit folosit", `${suma} lei`)}${kv("De plătit la comandă", `${dePlata} lei (din ${pret} lei)`)}
        </table>
        <p>Când trimite comanda (de pe adresa ${esc(a.email)}), confirmați plata după ce intră diferența de <strong>${dePlata} lei</strong>${dePlata === 0 ? " — comanda e acoperită integral, o puteți confirma direct" : ""}.</p>
        <p style="color:#64748b;font-size:13px;">Dacă se răzgândește, ștergeți rândul „credit” din voucherele partenerului și suma revine în contul lui.</p>`,
      ),
    }).catch((e) => console.error("[afiliati/credit] email admin", e)),
    sendEmail({
      to: a.email,
      replyTo: ADMIN_EMAIL,
      subject: `Am rezervat ${suma} lei din câștigul dumneavoastră pentru o comandă`,
      html: wrapEmail(
        "Creditul dumneavoastră e rezervat",
        `<p>Bună ziua${a.nume ? " " + esc(a.nume.split(/\s+/)[0]) : ""},</p>
        <p>Am rezervat <strong>${suma} lei</strong> din câștigul dumneavoastră pentru o comandă de publicare în 50 de ziare.</p>
        <p>${dePlata === 0 ? "Comanda este acoperită integral: nu mai aveți nimic de plătit." : `Mai aveți de plătit doar diferența de <strong>${dePlata} lei</strong> (în loc de ${pret} lei).`}</p>
        <p><strong>Ce urmează:</strong> trimiteți comanda de aici, cu această adresă de email, și alegeți plata prin ordin de plată${dePlata === 0 ? "" : ` — plătiți ${dePlata} lei`}:</p>
        <p style="margin:18px 0;"><a href="${linkComanda}" style="background:#0f172a;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;">Trimite comanda</a></p>
        <p style="color:#64748b;font-size:13px;">V-ați răzgândit? Răspundeți la acest email și punem suma înapoi în contul dumneavoastră.</p>`,
      ),
    }).catch((e) => console.error("[afiliati/credit] email partener", e)),
  ]);

  return NextResponse.json({ ok: true, suma, dePlata, disponibil: r.disponibil, linkComanda });
}
