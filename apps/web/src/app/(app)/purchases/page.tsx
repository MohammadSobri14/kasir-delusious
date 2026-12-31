import type { Metadata } from "next";
import { ShoppingCart } from "lucide-react";

export const metadata: Metadata = {
  title: "Belanja Modal",
};

export default function PurchasesPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-bold text-foreground">Belanja Modal / Kulakan</h1>
        <p className="text-sm text-muted-foreground">
          Catat kulakan stok, hitung HPP rata-rata (WAC), dan simpan foto nota.
        </p>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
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
