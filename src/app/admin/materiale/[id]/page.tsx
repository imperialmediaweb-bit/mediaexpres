import { redirect, notFound } from "next/navigation";
import { citesteAflatDeLa } from "@/lib/aflat-de-la";
import Link from "next/link";
import { raportUrl as raportUrlMe } from "@/lib/raport-link";
import { ResellerBox } from "./ResellerBox";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Paperclip, ExternalLink } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { ensureOrderColumns } from "@/lib/ensure-columns";
import { orderSubmissions, publicationReports, clientMessages } from "@/db/schema";
import { etichetaSursa, paginaDeIntrare } from "@/lib/sursa";
import { etichetaRitm, ritmDupaId } from "@/lib/ritm";
import { campaniaPentruComanda, etichetaStareRetea, RETEA_URL } from "@/lib/retea";
import { TrimiteInRetea } from "./TrimiteInRetea";
import { findPackageById } from "@/data/packages";
import { OrderActions } from "./OrderActions";
import { CopyButton } from "./CopyButton";
import { cleanArticleText } from "@/lib/clean-text";
import { waLink } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

// UN SINGUR ECRAN PER COMANDA: articolul, pozele, datele clientului, plata,
// rapoartele trimise si mesajele lui — plus actiunile, acolo. Inainte trebuia
// sarit intre Materiale, Raport publicare, Trimite email si Emailuri, copiind
// manual adresa si titlul intre ele.

function fmt(d: Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("ro-RO", { dateStyle: "medium", timeStyle: "short" });
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1 text-sm">
      <span className="w-36 shrink-0 text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-brand-navy">{value}</span>
    </div>
  );
}

/**
 * 07.09.2026 — clientii scriu site-ul fara „https://" („www.tomaenache.ro").
 * Pus asa intr-un <a href>, browserul il ia ca adresa RELATIVA si ajunge la
 * mediaexpress.ro/admin/materiale/www.tomaenache.ro — link mort exact acolo
 * unde ai nevoie sa deschizi site-ul clientului.
 */
function adresaCompleta(u: string): string {
  const t = u.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export default async function MaterialDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = getSession();
  if (!session) redirect(`/admin/login?from=/admin/materiale/${params.id}`);
  // Coloana noua (fb_boost_paper) poate lipsi pana la fix-db; o adaugam aici.
  await ensureOrderColumns();

  const [r] = await db
    .select()
    .from(orderSubmissions)
    .where(eq(orderSubmissions.id, params.id))
    .limit(1);
  if (!r) notFound();

  const pkg = findPackageById(r.packageId);
  const isPublished = r.status === "published";
  const awaitingPay = r.status === "pending_payment";
  const isPaid = r.status === "paid";

  let images: { url: string; publicId?: string; capturaSite?: boolean }[] = [];
  try {
    images = JSON.parse(r.images || "[]");
  } catch {
    images = [];
  }
  let proof: { url: string; name: string; analiza?: {
    suma: string | null; data: string | null; beneficiar: string | null; iban: string | null;
    platitor: string | null; potrivire: string; observatii: string;
  } } | null = null;
  try {
    proof = r.paymentProof ? JSON.parse(r.paymentProof) : null;
  } catch {
    proof = null;
  }

  // Istoricul clientului, dupa email — leaga comanda de ce i-am trimis deja
  // si de ce ne-a scris, fara sa cauti prin alte pagini.
  const reports = await db
    .select()
    .from(publicationReports)
    .where(eq(publicationReports.email, r.email.toLowerCase()))
    .orderBy(desc(publicationReports.createdAt))
    .limit(5);
  const messages = await db
    .select()
    .from(clientMessages)
    .where(eq(clientMessages.email, r.email.toLowerCase()))
    .orderBy(desc(clientMessages.createdAt))
    .limit(5);

  // Campania din platforma de publicare, cautata dupa referinta comenzii sau
  // dupa email. Daca reteaua nu raspunde, pagina spune asta si merge mai departe.
  const retea = await campaniaPentruComanda(r.stripeSessionId, r.email, r.fbBoostPaper);
  const aflat = await citesteAflatDeLa(r.stripeSessionId);

  return (
    <div>
      <Link
        href="/admin/materiale"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-navy"
      >
        <ArrowLeft className="h-4 w-4" /> Toate materialele
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            awaitingPay
              ? "bg-amber-100 text-amber-900"
              : isPublished
                ? "bg-emerald-100 text-emerald-800"
                : "bg-red-100 text-red-800"
          }`}
        >
          {awaitingPay ? "⚠️ NEÎNCASATĂ (OP)" : isPaid ? "✅ ÎNCASATĂ — de publicat" : isPublished ? "Publicat" : "DE PUBLICAT"}
        </span>
        {r.isCasino && (
          <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            ⚠️ CAZINO
          </span>
        )}
        <span className="text-sm text-slate-500">
          {fmt(r.createdAt)} · {pkg ? `${pkg.name} — ${pkg.price} RON` : r.packageId}
                      {r.ziareAlese && <strong className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">{r.ziareAlese}</strong>}
        </span>
      </div>

      <h1 className="mt-3 font-serif text-2xl font-bold text-brand-navy">{r.title}</h1>
      <ResellerBox id={r.id} activ={Boolean(r.resellerFaraMarca)} linkAlb={"campanie" in retea && retea.campanie ? retea.campanie.raportUrl : null} />

      {/*
        „Ce am de facut ACUM", scris o singura data, sus.
        Pagina avea trei sectiuni numerotate si un badge de stare, dar
        raspunsul la intrebarea reala — care e urmatorul pas — trebuia dedus
        din ele. Banda asta il spune direct, dupa starea comenzii.
      */}
      {(() => {
        const pasi = awaitingPay
          ? {
              culoare: "border-amber-300 bg-amber-50 text-amber-900",
              titlu: "Următorul pas: emite factura și trimite-o",
              text: "Comanda nu e încasată. Emite factura în StartCo pe datele din dreapta, trimite-i-o de mai jos (pe email sau pe WhatsApp), iar când vezi banii în extras apasă „Confirmă plata”. Publicarea e blocată până atunci.",
            }
          : isPaid
            ? {
                culoare: "border-emerald-300 bg-emerald-50 text-emerald-900",
                titlu: "Următorul pas: publică articolul",
                text: "Banii au intrat. Copiază textul, publică pe cele 50 de ziare, apoi apasă „Marchează publicat”.",
              }
            : isPublished
              ? {
                  culoare: "border-sky-300 bg-sky-50 text-sky-900",
                  titlu: "Următorul pas: trimite raportul cu linkurile",
                  text: `Articolul e publicat. ${r.facebookOptIn ? `Pornește promovarea postării pe Facebook — 3 zile, ~20 lei, de pe pagina ${r.fbBoostPaper || "ziarului din județul clientului"}, țintit pe orașul lui. ` : ""}Apoi lipește linkurile mai jos și trimite raportul — PDF-ul și Excelul se generează automat.`,
                }
              : {
                  culoare: "border-slate-300 bg-slate-50 text-slate-700",
                  titlu: "Următorul pas: publică articolul",
                  text: "Plata e confirmată. Publică pe cele 50 de ziare, apoi marchează comanda ca publicată.",
                };
        return (
          <div className={`mt-4 rounded-xl border-2 p-4 ${pasi.culoare}`}>
            <p className="font-serif text-base font-bold">{pasi.titlu}</p>
            <p className="mt-1 text-sm leading-relaxed">{pasi.text}</p>
          </div>
        );
      })()}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* Stanga: materialele */}
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-lg font-bold text-brand-navy">Articolul</h2>
              {/* Curatat la copiere, nu doar la intrare: comenzile vechi sunt deja in
                  baza cu spatii duble si randuri rupte din PDF — exact textul care a
                  ajuns o data pe ziare asa cum era. */}
              <CopyButton text={cleanArticleText(r.body)} label="Copiază textul" />
            </div>
            {r.metaDescription && (
              <p className="mt-2 text-xs text-slate-500">
                <strong>Meta:</strong> {r.metaDescription}
              </p>
            )}
            {r.keywords && (
              <p className="mt-1 text-xs text-slate-500">
                <strong>Cuvinte-cheie:</strong> {r.keywords}
              </p>
            )}

            {/*
              Linkurile, scoase din text si puse la vedere.
              Fara asta, cel care publica trebuia sa citeasca tot articolul ca
              sa ghiceasca ce cuvinte se leaga si unde — sau publica fara
              linkuri, adica exact lucrul pentru care plateste clientul.
            */}
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Linkuri de pus în articol
              </p>
              {r.linkNotes?.trim() ? (
                <div className="mt-2 rounded-md border border-amber-300 bg-white p-2">
                  <p className="text-[11px] font-semibold text-amber-900">
                    Clientul a scris pe ce cuvinte vrea linkul (ancoră → adresă):
                  </p>
                  <p className="mt-1 whitespace-pre-wrap font-mono text-xs text-slate-800">{r.linkNotes.trim()}</p>
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-amber-800">
                  Clientul nu a scris pe ce cuvinte vrea linkul.
                </p>
              )}
              {(() => {
                const found = Array.from(
                  new Set((r.body.match(/https?:\/\/[^\s<>")\]]+/gi) || []).map((u) =>
                    u.replace(/[.,;:)]+$/, ""),
                  )),
                );
                const site = r.siteUrl?.trim();
                const all = site && !found.includes(site) ? [site, ...found] : found;
                if (all.length === 0) {
                  return (
                    <p className="mt-1 text-xs text-slate-600">
                      Niciun link în text. Cel mai des, clientul a scris articolul în Word
                      cu linkuri puse pe cuvinte — la lipire rămâne doar textul ancoră, iar
                      adresa se pierde. Caută în articol expresii care sună a link (&bdquo;poți
                      accesa…&rdquo;, numele firmei, numele serviciului) și leagă-le către site-ul
                      lui. Dacă nu ai nici site, întreabă-l înainte să publici.
                    </p>
                  );
                }
                return (
                  <ul className="mt-2 space-y-1">
                    {all.map((u) => (
                      <li key={u} className="flex items-center gap-2 text-xs">
                        <a
                          href={adresaCompleta(u)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-w-0 flex-1 truncate font-mono text-brand-red hover:underline"
                        >
                          {u}
                        </a>
                        <CopyButton text={u} label="copiază" />
                      </li>
                    ))}
                  </ul>
                );
              })()}
              <p className="mt-2 text-[11px] leading-relaxed text-amber-900">
                Dacă linkul apare scris în text, leagă exact cuvintele din jurul lui.
                Dacă nu apare deloc, ancora implicită e numele firmei
                {r.companyName ? ` („${r.companyName}")` : ""} către site.
              </p>
            </div>
            <div className="mt-3 max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              {r.body}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-brand-navy">
              Poze ({images.length}/3)
            </h2>
            {images.length === 0 ? (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <strong>Clientul nu a urcat nicio poză.</strong> Caseta de email de mai jos
                e deja completată cu cererea de poze — apeși Trimite. Sau i le ceri pe
                WhatsApp{r.contactPhone ? ` la ${r.contactPhone}` : ""}. Dacă nu răspunde,
                publici cu o imagine tematică.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-3">
                {images.map((img, i) => (
                  <a
                    key={img.url}
                    href={img.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative block"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt=""
                      className="h-32 w-44 rounded-lg border border-slate-200 object-cover"
                    />
                    {img.capturaSite && (
                      <span className="absolute bottom-1 left-1 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        CAPTURĂ SITE — fără poze de la client
                      </span>
                    )}
                    {i === r.featuredIndex && (
                      <span className="absolute left-1 top-1 rounded bg-brand-red px-1.5 py-0.5 text-[10px] font-bold text-white">
                        REPREZENTATIVĂ
                      </span>
                    )}
                  </a>
                ))}
              </div>
            )}
          </section>

          <OrderActions
            id={r.id}
            email={r.email}
            clientName={r.companyName || ""}
            articleTitle={r.title}
            contactPhone={r.contactPhone}
            isPublished={isPublished}
            awaitingPayment={awaitingPay}
            hasImages={images.length > 0}
            raportUrl={raportUrlMe(r.id)}
          />
        </div>

        {/* Dreapta: clientul si istoricul */}
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-brand-navy">Clientul</h2>
            <div className="mt-2">
              <Row label="Firmă" value={<strong>{r.companyName || "—"}</strong>} />
              <Row
                label="Email"
                value={
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-xs">{r.email}</span>
                    <CopyButton text={r.email} label="copiază" />
                  </span>
                }
              />
              <Row
                label="Telefon"
                value={
                  waLink(r.contactPhone) ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <span>{r.contactPhone}</span>
                      <a
                        href={waLink(r.contactPhone)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        WhatsApp
                      </a>
                    </span>
                  ) : (
                    r.contactPhone || "—"
                  )
                }
              />
              {/*
                25.09.2026 — CUI-ul si adresa se citesc din AMBELE perechi de
                coloane: `company_cui` (cea veche, pe care o afisa pagina) si
                `cui` (adaugata pe 21.09, in care scria formularul). Comenzile
                dintre 21 si 25.09 au datele doar in a doua. Randul apare
                mereu, cu „—" cand lipseste, ca sa se vada dintr-o privire ca
                trebuie cerut clientului, nu ascuns ca si cum n-ar exista.
              */}
              {(() => {
                const cui = r.companyCui || r.cui || "";
                const adresa = r.companyAddress || r.billingAddress || "";
                return (
                  <>
                    <Row
                      label="CUI"
                      value={
                        cui ? (
                          <span className="flex items-center gap-2">
                            <strong>{cui}</strong>
                            <CopyButton text={cui} label="copiază" />
                          </span>
                        ) : (
                          <span className="text-amber-700">— (nu l-a scris; cere-l pe WhatsApp înainte de factură)</span>
                        )
                      }
                    />
                    <Row label="Adresă" value={adresa || "—"} />
                  </>
                );
              })()}
              <Row
                label="Site"
                value={
                  r.siteUrl ? (
                    <a
                      href={adresaCompleta(r.siteUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-red hover:underline"
                    >
                      {r.siteUrl}
                    </a>
                  ) : (
                    "—"
                  )
                }
              />
            </div>
          </section>

          {/*
            12.09.2026 — „poți face legătura între comenzile MediaExpres și
            rețea?". Aici e: ce a publicat reteaua pentru comanda asta, fara sa
            deschizi a doua aplicatie, si raportul gata de trimis.
          */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-brand-navy">Campania în rețea</h2>
            {/* 04.10.2026 — comanda pleaca singura in retea la trimiterea articolului / confirmarea platii; aici vezi daca a ajuns si o poti (re)trimite. */}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              {r.reteaId ? (
                <span className="text-emerald-700">
                  Trimisă în rețea: comanda #{r.reteaId}
                  {r.reteaTrimisLa ? `, ${fmt(new Date(r.reteaTrimisLa))}` : ""}. Stă acolo ca „material primit”, nepublicată, până o pornești tu.
                </span>
              ) : r.reteaEroare ? (
                <span className="text-red-700">Nu a ajuns în rețea: {r.reteaEroare}</span>
              ) : (
                <span className="text-slate-500">Încă netrimisă în rețea.</span>
              )}
              <TrimiteInRetea id={r.id} trimisa={Boolean(r.reteaId)} faraSite={!r.siteUrl && !/https?:\/\//i.test(r.linkNotes || "")} />
            </div>
            {retea.stare === "gasita" ? (
              <div className="mt-2">
                <Row label="Stare" value={etichetaStareRetea(retea.campanie.stare)} />
                <Row
                  label="Publicate"
                  value={
                    <span>
                      <strong>{retea.campanie.articoleLive}</strong> live din {retea.campanie.articole} programate
                      {retea.campanie.articole > 0 && (
                        <span className="ml-2 inline-block h-2 w-32 overflow-hidden rounded-full bg-slate-200 align-middle">
                          <span
                            className="block h-2 rounded-full bg-green-500"
                            style={{ width: `${Math.round((retea.campanie.articoleLive / retea.campanie.articole) * 100)}%` }}
                          />
                        </span>
                      )}
                    </span>
                  }
                />
                {retea.campanie.ultimulLa && <Row label="Ultimul articol" value={fmt(new Date(retea.campanie.ultimulLa))} />}
                <Row
                  label="Potrivire"
                  value={
                    retea.campanie.potrivire === "referinta" ? (
                      "după referința comenzii (exactă)"
                    ) : (
                      <span className="text-amber-700">după email — verifică să fie campania bună (#{retea.campanie.id}, {retea.campanie.client})</span>
                    )
                  }
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {retea.campanie.raportUrl && (
                    <a
                      href={retea.campanie.raportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-lg border border-brand-navy px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-brand-navy hover:text-white"
                    >
                      Raportul public
                    </a>
                  )}
                  <a
                    href={`/admin/rapoarte?email=${encodeURIComponent(r.email)}&client=${encodeURIComponent(r.companyName || "")}&titlu=${encodeURIComponent(r.title || "")}${retea.campanie.raportUrl ? `&raport=${encodeURIComponent(retea.campanie.raportUrl)}` : ""}`}
                    className="inline-flex items-center rounded-lg bg-brand-red px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-red/90"
                  >
                    Trimite raportul clientului
                  </a>
                  <a
                    href={`${RETEA_URL}/admin/comenzi`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:underline"
                  >
                    Deschide în rețea →
                  </a>
                </div>
              </div>
            ) : retea.stare === "negasita" ? (
              <p className="mt-2 text-sm text-slate-600">
                Nicio campanie în rețea pentru referința <span className="font-mono text-xs">{r.stripeSessionId}</span> sau
                emailul {r.email}. Când o creezi în rețea, pune referința de mai sus la „comandă externă” ca să se lege singură.
              </p>
            ) : retea.stare === "neconfigurat" ? (
              <p className="mt-2 text-sm text-slate-500">
                Legătura cu rețeaua nu e configurată: lipsește RETEA_KEY (valoarea CRON_SECRET din aplicația rețelei) în Railway.
              </p>
            ) : (
              <p className="mt-2 text-sm text-amber-700">Rețeaua nu a răspuns acum ({retea.mesaj}). Reîncarcă pagina.</p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-brand-navy">Comanda</h2>
            <div className="mt-2">
              <Row
                label="Plată"
                value={
                  r.paymentMethod === "nedecis" ? (
                    <strong className="text-blue-700">neplătită încă (pe pagina de plată)</strong>
                  ) : r.paymentMethod === "op" ? (
                    <strong className="text-amber-700">transfer bancar (OP)</strong>
                  ) : (
                    "card (Stripe)"
                  )
                }
              />
              <Row label="Sursă" value={etichetaSursa(r.source)} />
              <Row label="A intrat pe" value={paginaDeIntrare(r.source) || "— (nereținut, comandă veche)"} />
              <Row label="Ne-a găsit (spune clientul)" value={aflat || "—"} />
              <Row
                label="Publicare"
                value={
                  r.uniquePerSite ? (
                    "variantă unică pe fiecare ziar"
                  ) : (
                    <strong className="text-amber-700">IDENTIC pe toate</strong>
                  )
                }
              />
              <Row
                label="Ritm ales"
                value={
                  r.ritm === "rapid" ? (
                    etichetaRitm(r.ritm)
                  ) : (
                    <strong className="text-amber-700">
                      {etichetaRitm(r.ritm)} — pune eșalonarea pe {ritmDupaId(r.ritm).ore} ore în rețea
                    </strong>
                  )
                }
              />
              <Row label="Facebook" value={r.facebookOptIn ? "da" : "NU (refuzat)"} />
              {r.facebookOptIn && (
                <Row
                  label="Promovare FB, 3 zile"
                  value={r.fbBoostPaper || "alegem noi — ziarul din județul clientului"}
                />
              )}
              <Row label="Scris cu AI" value={r.generatedByAi ? "da" : "text propriu"} />
              <Row
                label="Referință"
                value={<span className="font-mono text-[11px]">{r.stripeSessionId}</span>}
              />
              {r.publishedAt && <Row label="Publicat la" value={fmt(r.publishedAt)} />}
            </div>
            {proof && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm">
                <span className="text-slate-600">Dovada plății:</span>{" "}
                <a
                  href={proof.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-red hover:underline"
                >
                  {proof.name}
                </a>
                {/* Ce a citit chatul pe dovada, ca sa confirmi dintr-o privire.
                    E o citire a pozei, nu o verificare bancara. */}
                {proof.analiza && (
                  <span className="mt-2 block border-t border-amber-200 pt-2 text-xs text-slate-700">
                    <strong>
                      {proof.analiza.potrivire === "da"
                        ? "✅ Se potrivește"
                        : proof.analiza.potrivire === "partial"
                          ? "⚠️ Parțial — verifică"
                          : proof.analiza.potrivire === "nu"
                            ? "❌ Nu pare dovadă de plată"
                            : "❔ Necitită automat"}
                    </strong>
                    {" · "}
                    {[proof.analiza.suma, proof.analiza.data, proof.analiza.beneficiar, proof.analiza.platitor && `de la ${proof.analiza.platitor}`]
                      .filter(Boolean)
                      .join(" · ") || "fără date"}
                    {proof.analiza.observatii && <span className="block text-slate-500">{proof.analiza.observatii}</span>}
                    <span className="block text-slate-500">Confirmă în extras înainte să publici.</span>
                  </span>
                )}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-brand-navy">Istoric</h2>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Rapoarte trimise
            </p>
            {reports.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">Niciunul încă.</p>
            ) : (
              <ul className="mt-1 space-y-1 text-sm">
                {reports.map((rep) => {
                  let count = 0;
                  try {
                    count = (JSON.parse(rep.links || "[]") as unknown[]).length;
                  } catch {
                    count = 0;
                  }
                  return (
                    <li key={rep.id} className="text-slate-700">
                      {fmt(rep.createdAt)} — <strong>{count}</strong> linkuri
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Mesaje
            </p>
            {messages.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">Niciunul.</p>
            ) : (
              <ul className="mt-1 space-y-2 text-sm">
                {messages.map((m) => (
                  <li key={m.id} className="text-slate-700">
                    <span className="text-xs text-slate-500">
                      {m.fromClient ? "Client" : "Noi"} · {fmt(m.createdAt)}
                    </span>
                    <br />
                    <span className="line-clamp-2">{m.body}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={`/admin/emailuri?q=${encodeURIComponent(r.email)}`}
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-red hover:underline"
            >
              Toate emailurile cu el <ExternalLink className="h-3 w-3" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
