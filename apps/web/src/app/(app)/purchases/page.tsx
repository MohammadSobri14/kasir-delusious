import type { Metadata } from "next";
import { ShoppingCart } from "lucide-react";

export const metadata: Metadata = {
  title: "Belanja Modal",
};

export default function PurchasesPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Belanja Modal / Kulakan
          </h1>
          <p className="text-sm text-muted-foreground">
            Catat kulakan stok, hitung HPP rata-rata (WAC), dan simpan foto nota.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
          Tahap POS-03
        </span>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/90 px-6 py-12 text-center card-elevated">
        <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md">
          <ShoppingCart className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Dijadwalkan di POS-03
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Form kulakan dengan pilihan sumber dana Kas Warung, Modal Pribadi, dan Bank akan tersedia di tahap POS-03.
        </p>
      </div>
    </section>
  );
}
