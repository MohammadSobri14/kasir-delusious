import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";

export const metadata: Metadata = {
  title: "Laporan",
};

export default function ReportsPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-bold text-foreground">
          Laporan Laba Rugi & Arus Kas
        </h1>
        <p className="text-sm text-muted-foreground">
          Pantau omzet, HPP, laba bersih per kategori, arus kas, dan ekspor CSV.
        </p>
      </header>
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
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
