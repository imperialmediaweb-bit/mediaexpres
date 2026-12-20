import { gasesteComanda } from "@/lib/comanda-ref";
import { raportUrl } from "@/lib/raport-link";
import { NextRequest, NextResponse } from "next/server";
import { eticheteazaAlegerea } from "@/lib/zona-pachet";
import { z } from "zod";
import { mesajZod } from "@/lib/mesaj-zod";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { ensureOrderColumns } from "@/lib/ensure-columns";
import { orderSubmissions, users } from "@/db/schema";
import { cuiPropriu, emailFals } from "@/lib/comanda-falsa";
import { legaClicDeComanda } from "@/lib/google-clic";
import { sendEmail, wrapEmail, kv, escapeHtml as esc, ADMIN_EMAIL } from "@/lib/email";
import { findPackageById } from "@/data/packages";
import { SITE } from "@/data/site";
import { pornestePlataOp } from "@/lib/comanda-op";
import { lookupCui } from "@/lib/anaf";
import { CONTENT_DECLARATION_ERROR, screenContent, TITLU_DE_PROPUS, ARTICOL_DUPA_PLATA } from "@/lib/content-policy";
import { cleanArticleText, cleanTitle } from "@/lib/clean-text";
import { sursaDinCerere, etichetaSursa } from "@/lib/sursa";
import { salveazaAflatDeLa } from "@/lib/aflat-de-la";
import { RITM_IDS, etichetaRitm } from "@/lib/ritm";
import { auth } from "@/auth";
import { cuReducere, reducereComandaNoua, resellerActiv } from "@/lib/reseller";

export const runtime = "nodejs";

const fileSchema = z.object({ url: z.string().url().max(500), name: z.string().max(200) });

const schema = z.object({
  packageId: z.string().min(1).max(64),
  // Mesajele in romana: primul mesaj de eroare ajunge in caseta rosie a
  // clientului. Implicit, Zod raspundea in engleza („String must contain at
  // least 9 character(s)") — formularul valideaza si el, dar plasa de
  // siguranta trebuie sa vorbeasca aceeasi limba.
  email: z.string().email("Adresa de email nu e validă.").max(200),
  contactPhone: z.string().min(9, "Scrie numărul de telefon.").max(40),
  companyName: z.string().min(2, "Scrie denumirea firmei.").max(200),
  // 13.12.2026 — persoană fizică: fără CUI, factura pe nume (emisă de mână).
  companyCui: z.string().max(40).default(""),
  persoanaFizica: z.boolean().optional(),
  companyAddress: z.string().min(5, "Scrie adresa de facturare.").max(300),
  // Titlul lipseste cand clientul ne cere sa scriem noi articolul.
  title: z.string().max(300).optional().default(""),
  // Minimul de 100 de caractere se verifica mai jos, doar cand articolul vine
  // acum — la „Îl trimit după plată” corpul e gol.
  body: z.string().max(30000).default(""),
  /** 17.10.2026 — clientul trimite articolul abia dupa plata. */
  articolDupa: z.boolean().default(false),
  /**
   * 17.10.2026 — „op" = comanda direct prin transfer (pagina veche);
   * „later" = formularul nou, unde metoda de plata se alege DUPA trimitere,
   * pe /comanda/plata/[ref]. La „later" nu pleaca nici factura, nici emailul
   * cu contul: omul poate alege cardul.
   */
  plata: z.enum(["op", "later"]).default("op"),
  siteUrl: z.string().max(300).optional(),
  // Ce cuvinte se leaga si incotro — vezi comentariul din formular.
  linkNotes: z.string().max(4000).optional(),
  images: z.array(fileSchema).max(5).default([]),
  featuredIndex: z.number().int().min(0).max(4).default(0),
  // Optionala prin decizie de flux, nu din comoditate: cerinta obligatorie il
  // punea pe client sa fi platit INAINTE sa fi primit vreo factura — iar o
  // firma nu vireaza bani fara document. Incasarea o vedem in extras oricum;
  // dovada ramane un accelerator pentru cine o are deja.
  paymentProof: fileSchema.optional(),
  facebookOptIn: z.boolean().default(true),
  vitrinaOk: z.boolean().default(true),
  linkuriSponsored: z.boolean().default(false),
  /** 30.11.2026 — „Comand pentru un client al meu": raport fara numele nostru. */
  resellerFaraMarca: z.boolean().default(false),
  uniquePerSite: z.boolean().default(true),
  /** Ritmul de publicare ales: rapid / zile3 / sapt2 (lib/ritm.ts). */
  ritm: z.enum(RITM_IDS).default("rapid"),
  // Bifa obligatorie, nu optionala cu default: intrebarea are rost doar daca
  // raspunsul e explicit. z.literal(true) refuza si `false`, si lipsa campului.
  contentDeclaration: z.literal(true, {
    errorMap: () => ({ message: CONTENT_DECLARATION_ERROR }),
  }),
  isCasino: z.boolean().default(false),
  // 19.11.2026 — „De unde ați aflat de noi?" (bifat in formular).
  aflatDeLa: z.string().max(120).optional(),
  // Ziarul din lista pe care promovam postarea 3 zile; gol = alegem noi.
  fbBoostPaper: z.string().max(120).optional(),
  // 08.10.2026 — zona (Regional) sau ziarul (Local), lib/zona-pachet.ts.
  alegere: z.string().max(80).optional(),
});

/**
 * Comanda prin transfer bancar (OP) — plasata INAINTE de plata.
 *
 * La card, Stripe confirma incasarea automat. La OP, ordinea e cea fireasca
 * intre firme: clientul trimite comanda (materiale + date de facturare),
 * primeste automat factura pe email si plateste pe baza ei. Comanda sta in
 * "pending_payment" pana cand adminul vede banii in extras si confirma —
 * gardul din PATCH /api/admin/materiale/[id] refuza publicarea inainte.
 * Dovada platii e optionala, doar ca accelerator de confirmare.
 */
export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON invalid" }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: mesajZod(parsed.error, raw) },
      { status: 400 },
    );
  }
  const d = parsed.data;
  if (!d.persoanaFizica && d.companyCui.replace(/\D/g, "").length < 2) {
    return NextResponse.json({ ok: false, error: "Scrie CUI-ul firmei — sau bifează „Sunt persoană fizică”." }, { status: 400 });
  }
  if ((d.companyCui && cuiPropriu(d.companyCui)) || emailFals(d.email)) {
    return NextResponse.json(
      { ok: false, error: "Comanda nu poate fi înregistrată cu aceste date. Scrie CUI-ul firmei tale și un email real." },
      { status: 400 },
    );
  }
  if (d.articolDupa) {
    d.body = ARTICOL_DUPA_PLATA;
  } else if (d.body.trim().length < 100) {
    return NextResponse.json(
      { ok: false, error: "Articolul trebuie să aibă minimum 100 de caractere." },
      { status: 400 },
    );
  }
  const alegerea = eticheteazaAlegerea(d.packageId, d.alegere);
  if (!alegerea.ok) return NextResponse.json({ ok: false, error: alegerea.eroare }, { status: 400 });
  // Curatam la intrare, o singura data, si tot lantul de dupa — email, admin,
  // copiere, publicare — vede text de om, nu gunoi de PDF.
  d.title = cleanTitle(d.title.trim() || TITLU_DE_PROPUS);
  if (!d.articolDupa) d.body = cleanArticleText(d.body);

  // 17.10.2026 — pe comanda (si apoi pe factura) merg numele si adresa
  // OFICIALE de la ANAF. CUI inexistent = oprim aici, cu mesaj; ANAF picat =
  // lasam ce a scris clientul, factura automata il verifica oricum din nou.
  const anaf = d.persoanaFizica ? ({ status: "skipped" } as const) : await lookupCui(d.companyCui);
  if (anaf.status === "invalid" || anaf.status === "not_found") {
    return NextResponse.json(
      { ok: false, error: "Nu am găsit firma la ANAF după acest CUI. Verifică-l și încearcă din nou." },
      { status: 400 },
    );
  }
  if (anaf.status === "found") {
    d.companyCui = anaf.company.cui;
    d.companyName = anaf.company.name;
    if (anaf.company.address) d.companyAddress = anaf.company.address;
  }

  const pkg = findPackageById(d.packageId);
  if (!pkg) {
    return NextResponse.json({ ok: false, error: "Pachet inexistent" }, { status: 400 });
  }
  const email = d.email.toLowerCase();

  // 20.12.2026 — reducerea de reseller: doar pentru contul LOGAT al unei agenții
  // active, pe comenzile făcute pe emailul contului (altfel oricine ar scrie
  // emailul unei agenții și ar lua prețul ei). Treptele: lib/reseller.ts.
  let reducere = 0;
  try {
    const emailCont = (await auth())?.user?.email?.toLowerCase();
    if (emailCont && emailCont === email && (await resellerActiv(email))) {
      reducere = await reducereComandaNoua(email);
    }
  } catch (e) {
    console.error("[comanda/transfer] reducere reseller:", e);
  }
  const pret = cuReducere(pkg.price, reducere);

  // Identificator propriu, in acelasi camp unic ca la Stripe — o comanda OP nu
  // se poate trimite de doua ori din aceeasi pagina.
  const laPlata = d.plata === "later";
  const reference = `${laPlata ? "cmd" : "op"}_${crypto.randomUUID()}`;
  // O comandă cu reducere de reseller nu aduce și comision de recomandare:
  // sursa ei e contul de reseller, nu linkul vreunui partener.
  const sursa = reducere ? "reseller|cont|" : sursaDinCerere(req);
  // 12.12.2026 — clicul Google legat de e-mail, pentru conversia offline la plata OP.
  void legaClicDeComanda(req, email);

  // 26.11.2026 (MARIANA SERBAN COLORS: 2 comenzi + 2 facturi, 208 si 209, la
  // cateva minute): aceeasi firma, acelasi pachet, inca neplatita, in ultimele
  // COMANDA_DUBLA_ORE (2) ore = aceeasi comanda trimisa din nou. Nu se face alta
  // si nu pleaca alta factura; textul si pozele noi le inlocuiesc pe cele vechi.
  try {
    await ensureOrderColumns();
    const ore = Number(process.env.COMANDA_DUBLA_ORE || 2);
    const [dubla] = await db
      .select({ id: orderSubmissions.id, ref: orderSubmissions.stripeSessionId })
      .from(orderSubmissions)
      .where(
        and(
          eq(orderSubmissions.email, email),
          eq(orderSubmissions.packageId, d.packageId),
          eq(orderSubmissions.status, "pending_payment"),
          gt(orderSubmissions.createdAt, new Date(Date.now() - ore * 3600_000)),
          // 20.12.2026 — o agenție comandă pentru mai mulți clienți la rând, de pe același email:
          // la ea „aceeași comandă trimisă din nou" înseamnă și același titlu.
          ...(reducere || d.resellerFaraMarca ? [eq(orderSubmissions.title, d.title)] : []),
        ),
      )
      .orderBy(desc(orderSubmissions.createdAt))
      .limit(1);
    if (dubla?.ref && ore > 0) {
      await db
        .update(orderSubmissions)
        .set({
          title: d.title,
          body: d.body,
          images: JSON.stringify(d.images),
          featuredIndex: d.featuredIndex,
          siteUrl: d.siteUrl || null,
          linkNotes: d.linkNotes?.trim() || null,
        })
        .where(eq(orderSubmissions.id, dubla.id));
      console.warn("[comanda/transfer] comanda trimisa din nou, folosesc", dubla.ref);
      return NextResponse.json({ ok: true, ref: dubla.ref, dejaPrimita: true, raport: raportUrl(dubla.id) });
    }
  } catch (e) {
    console.error("[comanda/transfer] verificare dubla:", e);
  }

  try {
    await ensureOrderColumns();
    if (d.aflatDeLa) await salveazaAflatDeLa(reference, d.aflatDeLa);
    await db.insert(orderSubmissions).values({
      stripeSessionId: reference,
      source: sursa,
      fbBoostPaper: d.fbBoostPaper?.trim() || null,
      linkNotes: d.linkNotes?.trim() || null,
      email,
      packageId: d.packageId,
      title: d.title,
      body: d.body,
      companyName: d.companyName,
      companyCui: d.companyCui,
      companyAddress: d.companyAddress,
      siteUrl: d.siteUrl || null,
      contactPhone: d.contactPhone,
      images: JSON.stringify(d.images),
      featuredIndex: d.featuredIndex,
      facebookOptIn: d.facebookOptIn,
      vitrinaOk: d.vitrinaOk,
      linkuriSponsored: d.linkuriSponsored,
      resellerFaraMarca: d.resellerFaraMarca,
      resellerDiscount: reducere,
      uniquePerSite: d.uniquePerSite,
      ritm: d.ritm,
      isCasino: d.isCasino,
      // 04.11.2026 — factura pleaca automat imediat dupa formular (cerut de proprietar).
      paymentMethod: "op",
      ziareAlese: alegerea.eticheta,
      paymentProof: d.paymentProof ? JSON.stringify(d.paymentProof) : null,
      status: "pending_payment",
    });

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (!existing) {
      await db.insert(users).values({
        email,
        name: d.companyName,
        phone: d.contactPhone,
        companyName: d.companyName,
        companyCui: d.companyCui,
        companyAddress: d.companyAddress,
      });
    }
  } catch (err) {
    console.error("[comanda/transfer] db error:", err);
    return NextResponse.json(
      { ok: false, error: "Nu am putut salva comanda. Încearcă din nou." },
      { status: 500 },
    );
  }

  // Trierea NU opreste comanda. A fost, o vreme, o oprire: factura astepta
  // pana citea cineva articolul. Dar omul care a apasat "trimite" si primeste
  // "revenim in maximum o zi" nu asteapta — pleaca, si pierdem o vanzare buna
  // pentru un articol care in 9 cazuri din 10 era in regula.
  //
  // Aparearea reala e in alta parte: clientul bifeaza declaratia INAINTE de
  // plata, iar Termenii spun ca la declaratie falsa banii nu se restituie. Deci
  // riscul nu mai e financiar. Trierea ramane ca sa nu publicam din greseala —
  // e o alerta catre noi, inainte de publicare, nu o piedica pentru client.
  const screening = screenContent(d.title, d.body);

  await sendEmail({
    to: ADMIN_EMAIL,
    replyTo: email,
    subject: laPlata
      ? `📝 Comandă nouă, încă neplătită — ${d.companyName} (${pret} lei)`
      : `🏦 Comandă prin OP — ${d.companyName} (${pret} lei)`,
    html: wrapEmail(
      laPlata ? "Comandă nouă — proforma a plecat automat" : "Comandă nouă prin transfer bancar",
      `
      ${laPlata ? `<p style="background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;padding:12px;color:#1e3a8a;">Clientul a completat formularul. <strong>Proforma a plecat automat pe email (OP), încă n-a plătit. Factura StartCo iese abia când apeși „Confirmă plata”.</strong> Dacă nu plătește în câteva ore, merită un telefon: ${esc(d.contactPhone)}.</p>` : ""}
      ${d.articolDupa ? '<p style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px;"><strong>Articolul vine după plată</strong> — clientul l-a lăsat pentru mai târziu.</p>' : ""}
      ${screening.flagged ? '<p style="background:#fef2f2;border:2px solid #b91c1c;border-radius:8px;padding:12px;color:#b91c1c;"><strong>⚠️ CITEȘTE ARTICOLUL ÎNAINTE SĂ PUBLICI.</strong> Textul conține termeni din zona interzisă — vezi alerta separată. Comanda merge normal, proforma a plecat; verificarea o faci înainte de publicare, nu înainte de încasare. Dacă nu se poate publica, banii NU se restituie (art. 4 din Termeni, declarat de client la comandă).</p>' : ""}
      ${laPlata ? "" : '<p>Clientul a primit proforma. Factura se emite automat în StartCo pe datele de mai jos când apeși „Confirmă plata” în admin (după ce vezi încasarea în extras). Dacă nu reușește, primești un email separat „Factura de emis manual”.</p>'}
      <h3 style="margin:20px 0 8px;font-family:Georgia,serif;color:#111111;">Date pentru factură${d.persoanaFizica ? " — PERSOANĂ FIZICĂ, fără CUI: factura se emite de mână, pe nume" : anaf.status === "found" ? " (verificate la ANAF)" : " — ANAF n-a răspuns, sunt cele scrise de client"}</h3>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px;">
        ${kv("Denumire", d.companyName)}
        ${kv("CUI", d.companyCui)}
        ${kv("Adresă", d.companyAddress)}
        ${kv("Promovare Facebook (3 zile)", d.fbBoostPaper?.trim() || "alegem noi — ziarul din județul clientului")}
        ${kv("Email", email)}
        ${kv("Sumă", `${pret} RON${reducere ? ` (reseller −${reducere}%, din ${pkg.price} RON)` : ""}`)}
        ${kv("Serviciu", `${pkg.name}`)}
      </table>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        ${kv("Telefon", d.contactPhone)}
        ${kv("Categorie", d.isCasino ? "⚠️ CAZINO / iGaming" : "Standard")}
        ${kv("Publicare", d.uniquePerSite ? "variantă unică pe fiecare ziar" : "IDENTIC pe toate")}${d.linkuriSponsored ? kv("Linkuri", "marcate rel=\"sponsored\" (cerut de client)") : ""}${d.resellerFaraMarca ? kv("Reseller", "DA — comandă pentru clientul lui; raportul pleacă fără numele MediaExpres") : ""}
        ${kv("Ritm ales de client", etichetaRitm(d.ritm))}
        ${kv("Dovada plății", d.paymentProof ? "atașată de client (vezi mai jos)" : "neatașată — normal, plătește după ce primește proforma")}
        ${kv("De unde a venit", etichetaSursa(sursa))}
        ${kv("Ne-a găsit (spune clientul)", d.aflatDeLa || "—")}
      </table>
      ${d.paymentProof ? `<p><strong>Dovada plății:</strong> <a href="${esc(d.paymentProof.url)}">${esc(d.paymentProof.name)}</a></p>` : ""}
      <h3 style="margin:20px 0 8px;font-family:Georgia,serif;color:#111111;">${esc(d.title)}</h3>
      <div style="white-space:pre-wrap;border-left:3px solid #e5e5e5;padding-left:16px;margin:12px 0;color:#334155;">${esc(d.body.slice(0, 1500))}${d.body.length > 1500 ? "…" : ""}</div>
      ${d.linkNotes?.trim() ? `<p style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px;"><strong>Linkuri cerute de client:</strong><br/><span style="white-space:pre-wrap;">${esc(d.linkNotes.trim())}</span></p>` : ""}
      <p><strong>Poze:</strong> ${d.images.length}/3</p>
      <p style="margin-top:16px;"><a href="${SITE.url}/admin/materiale">Vezi materialele în admin →</a></p>
      `,
    ),
  });

  // Emailul „alege cum plătești" nu mai pleaca: pornestePlataOp trimite
  // emailul cu pasii si factura.

  // Factura (la OP) pleaca la final, prin pornestePlataOp — vezi lib/comanda-op.ts.
  if (screening.flagged) {
    await sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email,
      subject: `⚠️ CITEȘTE ÎNAINTE SĂ PUBLICI — ${d.companyName}`,
      html: wrapEmail(
        "Articol de citit înainte de publicare",
        `
        <p style="color:#b91c1c;"><strong>Comanda a mers normal — proforma a plecat, clientul poate plăti.</strong> Alerta asta e doar pentru tine: textul conține termeni din zona interzisă și trebuie citit <strong>înainte de publicare</strong>.</p>
        <p>Nu e o urgență financiară. Clientul a bifat la comandă declarația că articolul nu prezintă tratamente sau conținut interzis, iar art. 4 din Termeni spune că, dacă declarația e falsă, <strong>banii nu se restituie</strong>. Deci dacă nu se poate publica, nu ai de returnat nimic — doar de anunțat clientul.</p>
        ${kv("Motiv", screening.reason || "conținut interzis")}
        ${kv("Termeni găsiți", screening.hits.join(", "))}
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          ${kv("Client", esc(d.companyName))}
          ${kv("Email", esc(email))}
          ${kv("Telefon", esc(d.contactPhone))}
          ${kv("Sumă", `${pret} RON`)}
          ${kv("Referință", esc(reference))}
        </table>
        <h3 style="margin:20px 0 8px;font-family:Georgia,serif;color:#111111;">${esc(d.title)}</h3>
        <div style="white-space:pre-wrap;border-left:3px solid #e5e5e5;padding-left:16px;margin:12px 0;color:#334155;">${esc(d.body.slice(0, 4000))}${d.body.length > 4000 ? "…" : ""}</div>
        <p><strong>E în regulă?</strong> Publică normal, după ce vezi încasarea.<br/>
        <strong>Nu e?</strong> Scrie-i clientului că nu îl putem publica și de ce. Banii rămân la noi — a declarat altceva decât a trimis.</p>
        <p style="margin-top:16px;"><a href="${SITE.url}/admin/materiale">Vezi comanda în admin →</a></p>
        `,
      ),
    }).catch((e) => console.error("[comanda/transfer] alerta continut:", e));
  }

  {
    await pornestePlataOp({
      email,
      companyName: d.companyName,
      cui: d.companyCui,
      address: d.companyAddress,
      phone: d.contactPhone,
      pkgName: pkg.name,
      price: pret,
      reference,
      hasProof: Boolean(d.paymentProof),
    });
  }

  // 28.11.2026 — linkul de urmarire in timp real, aratat imediat in chat.
  const salvata = await gasesteComanda(reference).catch(() => null);
  return NextResponse.json({ ok: true, ref: reference, raport: salvata ? raportUrl(salvata.id) : undefined });
}
