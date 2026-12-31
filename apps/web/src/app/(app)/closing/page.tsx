import type { Metadata } from "next";
import { Wallet } from "lucide-react";

export const metadata: Metadata = {
  title: "Kasir Harian",
};

export default function ClosingPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-bold text-foreground">Buka & Tutup Kasir Harian</h1>
        <p className="text-sm text-muted-foreground">
          Input modal awal laci pagi hari dan cocokkan uang fisik saat tutup warung.
        </p>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Wallet className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Dijadwalkan di POS-07
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Perhitungan otomatis kas seharusnya dan pencatatan selisih kas akan hadir di tahap POS-07.
        </p>
      </div>
    </section>
  );
}
