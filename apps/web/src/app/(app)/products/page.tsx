import type { Metadata } from "next";
import { Package } from "lucide-react";

export const metadata: Metadata = {
  title: "Produk",
};

export default function ProductsPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">Katalog Produk</h1>
          <p className="text-sm text-muted-foreground">
            Kelola produk Olahan F&B, Es Krim AICE, dan Mainan Dinamis.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
          Tahap POS-02
        </span>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/90 px-6 py-12 text-center card-elevated">
        <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md">
          <Package className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Tahap Berikutnya: POS-02
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Daftar produk 3 mode, filter kategori, harga jual, HPP, dan indikator stok menipis akan dibangun pada langkah berikutnya.
        </p>
      </div>
    </section>
  );
}
