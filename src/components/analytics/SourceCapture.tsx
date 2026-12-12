"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  SURSA_COOKIE,
  SURSA_ZILE,
  citesteSursaDinBrowser,
  serializeazaSursa,
  sursaDinUrl,
} from "@/lib/sursa";

const GCLID_COOKIE = "me_gclid";

/**
 * Retine in cookie de unde a venit vizitatorul (vezi lib/sursa.ts).
 *
 * Ruleaza la fiecare schimbare de pagina, nu doar la prima: linkul din
 * reclama poate duce direct pe /oferta-500, iar omul poate reveni a doua zi
 * dintr-o alta reclama — atunci vrem sursa noua. Nu randeaza nimic.
 */
export function SourceCapture() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      // 12.12.2026 — codul clicului Google, ca vanzarile din WhatsApp / OP
      // sa poata fi trimise inapoi la Google Ads (lib/google-clic.ts).
      const gclid = new URLSearchParams(window.location.search).get("gclid");
      if (gclid && /^[A-Za-z0-9_-]{10,250}$/.test(gclid)) {
        const sec = window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${GCLID_COOKIE}=${encodeURIComponent(`${gclid}.${Math.floor(Date.now() / 1000)}`)}; Path=/; Max-Age=${
          90 * 86400
        }; SameSite=Lax${sec}`;
      }
    } catch {
      /* fara cookie-uri */
    }
    try {
      const rezultat = sursaDinUrl(window.location.search, document.referrer);
      if (!rezultat) return;
      const existent = citesteSursaDinBrowser();
      if (existent && !rezultat.suprascrie) return;
      const valoare = serializeazaSursa({ ...rezultat.sursa, page: window.location.pathname });
      if (valoare === existent) return;
      // aceeasi sursa, alta pagina: pastram prima pagina de intrare
      if (existent && existent.split("|").slice(0, 3).join("|") === valoare.split("|").slice(0, 3).join("|")) return;
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${SURSA_COOKIE}=${encodeURIComponent(valoare)}; Path=/; Max-Age=${
        SURSA_ZILE * 86400
      }; SameSite=Lax${secure}`;
    } catch {
      /* fara cookie-uri (mod privat strict) — comanda merge oricum */
    }
  }, [pathname]);

  return null;
}
