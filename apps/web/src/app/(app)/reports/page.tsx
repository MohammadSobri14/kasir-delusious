import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";

export const metadata: Metadata = {
  title: "Laporan",
};

export default function ReportsPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Laporan Laba Rugi & Arus Kas
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantau omzet, HPP, laba bersih per kategori, arus kas, dan ekspor CSV.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          Tahap POS-08 & POS-09
        </span>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/90 px-6 py-12 text-center card-elevated">
        <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <BarChart3 className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Dijadwalkan di POS-08 & POS-09
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Dashboard Laba Rugi (P&L), grafik perbandingan kategori, laporan Arus Kas, dan unduh CSV akan dibangun pada tahap POS-08 dan POS-09.
        </p>
      </div>
    </section>
  );
}
