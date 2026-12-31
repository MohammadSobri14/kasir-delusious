import type { Metadata } from "next";
import { Package } from "lucide-react";

export const metadata: Metadata = {
  title: "Produk",
};

export default function ProductsPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-bold text-foreground">Katalog Produk</h1>
        <p className="text-sm text-muted-foreground">
          Kelola produk Olahan F&B, Es Krim AICE, dan Mainan Dinamis.
        </p>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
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
