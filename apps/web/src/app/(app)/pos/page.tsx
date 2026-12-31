import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";

export const metadata: Metadata = {
  title: "Kasir",
};

export default function PosPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Kasir Cepat (POS)
          </h1>
          <p className="text-sm text-muted-foreground">
            Catat penjualan Makanan & Minuman, Es Krim AICE, dan Mainan dalam sekali ketuk.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300">
          Tahap POS-04
        </span>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/90 px-6 py-12 text-center card-elevated">
        <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-md">
          <ShoppingBag className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Layar Kasir Siap Dibangun di POS-04
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Fondasi login, RBAC, tema terang/gelap, dan navigasi sudah aktif. Setelah katalog produk (POS-02) selesai, grid produk cepat dan keranjang pembayaran akan tampil di sini.
        </p>
      </div>
    </section>
  );
}
