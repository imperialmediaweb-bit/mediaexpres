"use client";

export function Tipareste() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-brand-red px-5 py-3 font-semibold text-white hover:opacity-90 print:hidden"
    >
      Tipărește
    </button>
  );
}
