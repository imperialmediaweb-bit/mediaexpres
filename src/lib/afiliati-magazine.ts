/**
 * 20.12.2026 (owner: „da, dar să fie o sumă… de măcar 300 adunați") — partenerul
 * persoană fizică își alege magazinul de la care primește voucherul, iar plata
 * (voucher sau factură) pleacă de la PRAG_PLATA_LEI adunați.
 *
 * Fișier fără baza de date, ca să poată fi folosit și de formularul din browser.
 */
export const PRAG_PLATA_LEI = 300;

export const MAGAZINE = [
  { id: "emag", nume: "eMAG" },
  { id: "altex", nume: "Altex" },
  { id: "dedeman", nume: "Dedeman" },
  { id: "kaufland", nume: "Kaufland" },
] as const;

export type MagazinId = (typeof MAGAZINE)[number]["id"];
export const MAGAZIN_IDS = MAGAZINE.map((m) => m.id) as [MagazinId, ...MagazinId[]];

export function numeMagazin(id: string | null | undefined): string {
  return MAGAZINE.find((m) => m.id === id)?.nume ?? "eMAG";
}

/** „eMAG, Altex, Dedeman sau Kaufland" */
export const LISTA_MAGAZINE = MAGAZINE.map((m) => m.nume).join(", ").replace(/, ([^,]*)$/, " sau $1");
