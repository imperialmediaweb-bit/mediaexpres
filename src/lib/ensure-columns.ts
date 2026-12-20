import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Coloanele noi de pe comenzi se adauga in productie prin /api/admin/fix-db,
 * apelat de proprietar dupa deploy. Intre deploy si apel, orice INSERT cu
 * coloana noua ar cadea — adica exact comenzile pe care le asteptam. Plasa
 * de siguranta: acelasi ALTER idempotent, rulat o singura data pe proces,
 * inaintea primului insert. Costa un roundtrip la prima comanda, apoi nimic.
 */
let done: Promise<void> | null = null;

export function ensureOrderColumns(): Promise<void> {
  if (!done) {
    done = Promise.all([
      db.execute(sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "fb_boost_paper" text`),
      db.execute(
        sql`ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "material_reminder_at" timestamp, ADD COLUMN IF NOT EXISTS "material_alert_at" timestamp, ADD COLUMN IF NOT EXISTS "material_extern_at" timestamp`,
      ),
      db.execute(
        sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "payment_reminders_sent" integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "payment_reminder_at" timestamp`,
      ),
      db.execute(
        sql`ALTER TABLE "publication_report" ADD COLUMN IF NOT EXISTS "report_url" text`,
      ),
      db.execute(sql`ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "source" text`),
      db.execute(
        sql`ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "newspapers" text, ADD COLUMN IF NOT EXISTS "partner_ids" text`,
      ),
      db.execute(sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "source" text`),
      db.execute(
        sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "retea_id" integer, ADD COLUMN IF NOT EXISTS "retea_trimis_la" timestamp, ADD COLUMN IF NOT EXISTS "retea_eroare" text, ADD COLUMN IF NOT EXISTS "ziare_alese" text`,
      ),
      db.execute(
        sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "ritm" text NOT NULL DEFAULT 'rapid'`,
      ),
      db.execute(sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "link_notes" text`),
      db.execute(sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "reseller_fara_marca" boolean NOT NULL DEFAULT false`),
      db.execute(sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "reseller_discount" integer NOT NULL DEFAULT 0`),
      // 23.11.2026 — factura emisa pe comanda: reamintirile de plata o ataseaza.
      db.execute(
        sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "invoice_share_url" text, ADD COLUMN IF NOT EXISTS "invoice_label" text, ADD COLUMN IF NOT EXISTS "vitrina_ok" boolean NOT NULL DEFAULT true, ADD COLUMN IF NOT EXISTS "linkuri_sponsored" boolean NOT NULL DEFAULT false`,
      ),
      // 21.09.2026 — datele de facturare s-au mutat de pe pagina Stripe in
      // formularul de dupa plata. Fara coloanele astea, primul INSERT cade —
      // adica exact comanda pentru care s-a facut schimbarea.
      db.execute(
        sql`ALTER TABLE "order_submission" ADD COLUMN IF NOT EXISTS "cui" text, ADD COLUMN IF NOT EXISTS "billing_address" text`,
      ),
      db.execute(
        sql`ALTER TABLE "publisher"
          ADD COLUMN IF NOT EXISTS "analytics_proof_url" text,
          ADD COLUMN IF NOT EXISTS "facebook_followers" integer,
          ADD COLUMN IF NOT EXISTS "dofollow_links" boolean,
          ADD COLUMN IF NOT EXISTS "tier" text,
          ADD COLUMN IF NOT EXISTS "price_per_article" integer,
          ADD COLUMN IF NOT EXISTS "declaration_accepted" boolean NOT NULL DEFAULT false,
          ADD COLUMN IF NOT EXISTS "token_version" integer NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS "domain_authority" integer,
          ADD COLUMN IF NOT EXISTS "page_authority" integer,
          ADD COLUMN IF NOT EXISTS "spam_score" integer,
          ADD COLUMN IF NOT EXISTS "open_page_rank" real,
          ADD COLUMN IF NOT EXISTS "authority_checked_at" timestamp,
          ADD COLUMN IF NOT EXISTS "extra_options" text,
          ADD COLUMN IF NOT EXISTS "niche" text,
          ADD COLUMN IF NOT EXISTS "kind" text NOT NULL DEFAULT 'presa',
          ADD COLUMN IF NOT EXISTS "platform" text,
          ADD COLUMN IF NOT EXISTS "followers" integer,
          ADD COLUMN IF NOT EXISTS "avg_views" integer,
          ADD COLUMN IF NOT EXISTS "suspended_until" timestamp,
          ADD COLUMN IF NOT EXISTS "terms_version" text,
          ADD COLUMN IF NOT EXISTS "terms_accepted_at" timestamp,
          ADD COLUMN IF NOT EXISTS "terms_ip" text`,
      ),
    ])
      .then(() => undefined)
      .catch((e) => {
        done = null;
        console.error("[ensure-columns]", e);
      });
  }
  return done;
}

/**
 * Tabela plasarilor pe publicatii partenere.
 *
 * 14.09.2026 — pagina publica /plasare/[token] e deschisa de partener direct
 * din email, posibil inainte ca proprietarul sa fi rulat /api/admin/fix-db.
 * Daca tabela lipseste atunci, primul partener din viata firmei vede o
 * eroare. De aceea se creeaza si de aici, o singura data pe proces.
 */
let placementsDone: Promise<void> | null = null;

export function ensurePlacementTables(): Promise<void> {
  if (!placementsDone) {
    placementsDone = db
      .execute(
        sql`CREATE TABLE IF NOT EXISTS "placement" (
          "id" text PRIMARY KEY NOT NULL,
          "publisher_id" text NOT NULL,
          "order_submission_id" text,
          "client_label" text,
          "token_version" integer NOT NULL DEFAULT 0,
          "article_title" text NOT NULL,
          "article_body" text NOT NULL,
          "images" text NOT NULL DEFAULT '[]',
          "featured_index" integer NOT NULL DEFAULT 0,
          "link_notes" text,
          "tier" text,
          "price_partner" integer NOT NULL,
          "price_client" integer NOT NULL,
          "status" text NOT NULL DEFAULT 'trimis',
          "refusal_reason" text,
          "published_url" text,
          "sent_at" timestamp DEFAULT now() NOT NULL,
          "deadline_refuz" timestamp NOT NULL,
          "deadline_publicare" timestamp NOT NULL,
          "accepted_at" timestamp,
          "refused_at" timestamp,
          "published_at" timestamp,
          "online_until" timestamp,
          "expired_at" timestamp,
          "link_status" text,
          "link_checked_at" timestamp,
          "dofollow_expected" boolean NOT NULL DEFAULT true,
          "statement_id" text,
          "options" text,
          "admin_notes" text,
          "created_at" timestamp DEFAULT now() NOT NULL
        )`,
      )
      .then(() => db.execute(sql`ALTER TABLE "placement" ADD COLUMN IF NOT EXISTS "options" text`))
      .then(() =>
        db.execute(sql`ALTER TABLE "placement"
          ADD COLUMN IF NOT EXISTS "link_fail_count" integer NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS "link_detail" text,
          ADD COLUMN IF NOT EXISTS "link_alert_at" timestamp,
          ADD COLUMN IF NOT EXISTS "link_escalated_at" timestamp,
          ADD COLUMN IF NOT EXISTS "reminder_sent_at" timestamp,
          ADD COLUMN IF NOT EXISTS "replaces_id" text,
          ADD COLUMN IF NOT EXISTS "replaced_by_id" text,
          ADD COLUMN IF NOT EXISTS "refund_requested_at" timestamp`),
      )
      .then(() =>
        // 29.09.2026 — abaterile partenerilor si sumele de recuperat.
        db.execute(sql`CREATE TABLE IF NOT EXISTS "partner_strike" (
          "id" text PRIMARY KEY NOT NULL,
          "publisher_id" text NOT NULL,
          "placement_id" text,
          "reason" text NOT NULL,
          "created_at" timestamp DEFAULT now() NOT NULL
        )`),
      )
      .then(() =>
        db.execute(sql`CREATE TABLE IF NOT EXISTS "partner_deduction" (
          "id" text PRIMARY KEY NOT NULL,
          "publisher_id" text NOT NULL,
          "placement_id" text,
          "amount" integer NOT NULL,
          "reason" text NOT NULL,
          "statement_id" text,
          "created_at" timestamp DEFAULT now() NOT NULL
        )`),
      )
      .then(() =>
        // 29.09.2026 — cererile de plata ale partenerilor (lib/decont.ts).
        db.execute(
          sql`CREATE TABLE IF NOT EXISTS "partner_payout" (
            "id" text PRIMARY KEY NOT NULL,
            "publisher_id" text NOT NULL,
            "amount" integer NOT NULL DEFAULT 0,
            "placements_count" integer NOT NULL DEFAULT 0,
            "status" text NOT NULL DEFAULT 'cerut',
            "iban" text NOT NULL,
            "account_holder" text NOT NULL,
            "company" text,
            "cui" text,
            "invoice_number" text,
            "requested_at" timestamp DEFAULT now() NOT NULL,
            "paid_at" timestamp,
            "cancelled_at" timestamp,
            "admin_notes" text
          )`,
        ),
      )
      .then(() =>
        // 29.09.2026 — chatul client–partener (lib/mesaje-plasare.ts).
        db.execute(
          sql`CREATE TABLE IF NOT EXISTS "placement_message" (
            "id" text PRIMARY KEY NOT NULL,
            "placement_id" text NOT NULL,
            "sender" text NOT NULL,
            "body" text NOT NULL,
            "blocked" text,
            "created_at" timestamp DEFAULT now() NOT NULL
          )`,
        ),
      )
      .then(() => db.execute(sql`CREATE INDEX IF NOT EXISTS "placement_message_placement_idx" ON "placement_message" ("placement_id")`))
      .then(() => undefined)
      .catch((e) => {
        placementsDone = null;
        console.error("[ensure-columns] placement", e);
      });
  }
  return placementsDone;
}

/**
 * Acelasi motiv, pentru tabelul de recenzii: pagina /recenzie/[token] e
 * publica si clientul o deschide din emailul cu raportul, posibil inainte ca
 * proprietarul sa fi apelat fix-db. Fara plasa asta, prima recenzie s-ar
 * pierde — exact aia care conteaza, de la primul client multumit.
 */
let reviewsDone: Promise<void> | null = null;

export function ensureReviewsTable(): Promise<void> {
  if (!reviewsDone) {
    reviewsDone = db
      .execute(
        sql`CREATE TABLE IF NOT EXISTS "review" (
          "id" text PRIMARY KEY NOT NULL,
          "email" text NOT NULL,
          "display_name" text NOT NULL,
          "rating" integer NOT NULL DEFAULT 5,
          "quote" text NOT NULL,
          "site_url" text,
          "consent_public" boolean NOT NULL DEFAULT false,
          "source" text NOT NULL DEFAULT 'form',
          "created_at" timestamp DEFAULT now() NOT NULL
        )`,
      )
      .then(() => undefined)
      .catch((e) => {
        reviewsDone = null;
        console.error("[ensure-columns] review", e);
      });
  }
  return reviewsDone;
}

/** Tabelele autoblogului (03.10.2026): create la prima folosire, idempotent. */
let blogDone: Promise<void> | null = null;

export function ensureBlogTables(): Promise<void> {
  if (!blogDone) {
    blogDone = Promise.all([
      db.execute(sql`CREATE TABLE IF NOT EXISTS "blog_post" (
        "id" text PRIMARY KEY,
        "slug" text NOT NULL UNIQUE,
        "keyword" text NOT NULL,
        "title" text NOT NULL,
        "excerpt" text NOT NULL,
        "body_html" text NOT NULL,
        "tags" text NOT NULL DEFAULT '[]',
        "cover_url" text,
        "cover_credit" text,
        "cover_source" text,
        "status" text NOT NULL DEFAULT 'published',
        "published_at" timestamp NOT NULL DEFAULT now(),
        "fb_post_id" text,
        "fb_posted_at" timestamp,
        "fb_error" text,
        "created_at" timestamp NOT NULL DEFAULT now()
      )`),
      db.execute(sql`CREATE TABLE IF NOT EXISTS "blog_keyword" (
        "id" text PRIMARY KEY,
        "keyword" text NOT NULL,
        "status" text NOT NULL DEFAULT 'pending',
        "position" integer NOT NULL DEFAULT 0,
        "post_id" text,
        "error" text,
        "used_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT now()
      )`),
      db.execute(sql`CREATE TABLE IF NOT EXISTS "app_setting" (
        "key" text PRIMARY KEY,
        "value" text NOT NULL,
        "updated_at" timestamp NOT NULL DEFAULT now()
      )`),
    ])
      .then(() => undefined)
      .catch((e) => {
        blogDone = null;
        console.error("[ensure-columns] blog", e);
      });
  }
  return blogDone;
}
