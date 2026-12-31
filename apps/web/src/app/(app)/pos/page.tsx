import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";

export const metadata: Metadata = {
  title: "Kasir",
};

export default function PosPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-bold text-foreground">Kasir Cepat (POS)</h1>
        <p className="text-sm text-muted-foreground">
          Catat penjualan Makanan & Minuman, Es Krim AICE, dan Mainan dalam sekali ketuk.
        </p>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <ShoppingBag className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Layar Kasir Siap Dibangun di POS-04
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Fondasi login, RBAC, dan navigasi sudah aktif. Setelah katalog produk (POS-02) selesai, grid produk cepat dan keranjang pembayaran akan tampil di sini.
        </p>
      </div>
    </section>
  );
}
