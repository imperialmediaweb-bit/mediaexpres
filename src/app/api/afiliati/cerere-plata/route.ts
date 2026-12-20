import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { afiliatDupaToken, comenziAfiliat, comisionPrimulClient, voucherePartener, inregistreazaCererePlata } from "@/lib/afiliati";
import { PRAG_PLATA_LEI, numeMagazin } from "@/lib/afiliati-magazine";
import { sendEmail, wrapEmail, kv, escapeHtml as esc, ADMIN_EMAIL } from "@/lib/email";
import { SITE } from "@/data/site";

export const runtime = "nodejs";

const schema = z.object({ token: z.string().min(10).max(80) });

/**
 * 20.12.2026 (owner: „văd când face cererea?… dar poate nu vrea") — partenerul CERE plata
 * când vrea el, de la PRAG_PLATA_LEI adunați; altfel suma rămâne în cont, pentru comenzi.
 * Adminul primește emailul abia la cerere.
 */
export async function POST(req: NextRequest) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false, error: "Date invalide" }, { status: 400 });
  const a = await afiliatDupaToken(p.data.token);
  if (!a) return NextResponse.json({ ok: false, error: "Cont inexistent" }, { status: 404 });

  const castigat = (await comenziAfiliat(a.cod, comisionPrimulClient(a))).reduce((s, c) => s + c.comision, 0);
  const dat = (await voucherePartener(a.id)).reduce((s, v) => s + v.suma, 0);
  const dePrimit = Math.max(0, castigat - dat);
  if (dePrimit < PRAG_PLATA_LEI) {
    return NextResponse.json(
      { ok: false, error: `Plata se poate cere de la ${PRAG_PLATA_LEI} de lei adunați. Aveți ${dePrimit} lei.` },
      { status: 400 },
    );
  }
  const noua = await inregistreazaCererePlata(a.id, dePrimit);
  if (!noua) return NextResponse.json({ ok: true, suma: dePrimit, dejaCeruta: true });

  const ePersoana = a.tip === "persoana";
  const cum = ePersoana ? `voucher ${numeMagazin(a.magazin)}` : "transfer bancar, pe factura partenerului";
  await Promise.all([
    sendEmail({
      to: ADMIN_EMAIL,
      replyTo: a.email,
      subject: `Partener: ${a.nume} cere plata a ${dePrimit} lei (${ePersoana ? `voucher ${numeMagazin(a.magazin)}` : "pe factură"})`,
      html: wrapEmail(
        "Cerere de plată de la un partener",
        `<table style="width:100%;border-collapse:collapse;margin:12px 0;">
          ${kv("Partener", a.nume)}${kv("Email", a.email)}${kv("Telefon", a.telefon)}
          ${kv("Sumă", `${dePrimit} lei`)}${kv("Cum se plătește", cum)}
          ${ePersoana ? "" : kv("Firmă", `${a.firma}, CUI ${a.cui}`) + kv("IBAN", a.iban)}
        </table>
        <p>${ePersoana ? `Cumpărați voucherul de la ${esc(numeMagazin(a.magazin))} și trimiteți-i codul din admin, la Recomandări.` : "Partenerul a fost rugat să trimită factura pe email; plătiți după ce o primiți."}</p>
        <p><a href="${SITE.url}/admin/recomandari">Deschide Recomandări în admin</a></p>`,
      ),
    }).catch((e) => console.error("[afiliati/cerere-plata] email admin", e)),
    sendEmail({
      to: a.email,
      replyTo: ADMIN_EMAIL,
      subject: `Am primit cererea de plată: ${dePrimit} lei`,
      html: wrapEmail(
        "Cererea de plată a fost înregistrată",
        `<p>Bună ziua${a.nume ? " " + esc(a.nume.split(/\s+/)[0]) : ""},</p>
        <p>Am înregistrat cererea dumneavoastră de plată pentru <strong>${dePrimit} lei</strong>.</p>
        <p>${ePersoana ? `Vă trimitem pe email voucherul ${esc(numeMagazin(a.magazin))} în cel mult 5 zile lucrătoare.` : `Vă rugăm să ne trimiteți factura pentru ${dePrimit} lei, răspunzând la acest email. Plătim prin transfer bancar în contul ${esc(a.iban)} în cel mult 5 zile lucrătoare de la primirea ei.`}</p>`,
      ),
    }).catch((e) => console.error("[afiliati/cerere-plata] email partener", e)),
  ]);
  return NextResponse.json({ ok: true, suma: dePrimit });
}
