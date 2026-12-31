import type { Metadata } from "next";
import { Wallet } from "lucide-react";

export const metadata: Metadata = {
  title: "Kasir Harian",
};

export default function ClosingPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Buka & Tutup Kasir Harian
          </h1>
          <p className="text-sm text-muted-foreground">
            Input modal awal laci pagi hari dan cocokkan uang fisik saat tutup warung.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
          Tahap POS-07
        </span>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/90 px-6 py-12 text-center card-elevated">
        <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-blue-600 text-white shadow-md">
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
