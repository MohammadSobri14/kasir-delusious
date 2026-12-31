import type { Metadata } from "next";
import { PlusCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Catat Biaya",
};

export default function ExpensesPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Biaya Operasional, Waste & Prive
          </h1>
          <p className="text-sm text-muted-foreground">
            Catat pengeluaran harian, barang rusak/lumer, dan pengambilan pribadi secara terpisah.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
          Tahap POS-06
        </span>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/90 px-6 py-12 text-center card-elevated">
        <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md">
          <PlusCircle className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Dijadwalkan di POS-06
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Sub-tab OPEX, Waste/Rusak, dan Prive akan diimplementasikan setelah transaksi kasir siap.
        </p>
      </div>
    </section>
  );
}
