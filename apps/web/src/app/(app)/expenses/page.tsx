import type { Metadata } from "next";
import { PlusCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Catat Biaya",
};

export default function ExpensesPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-bold text-foreground">
          Biaya Operasional, Waste & Prive
        </h1>
        <p className="text-sm text-muted-foreground">
          Catat pengeluaran harian, barang rusak/lumer, dan pengambilan pribadi secara terpisah.
        </p>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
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
