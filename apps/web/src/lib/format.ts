const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/**
 * Format angka integer Rupiah (BIGINT) menjadi format "Rp15.000" tanpa desimal.
 * Memenuhi aturan FIN-01 & FE-03.
 */
export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return rupiahFormatter.format(safe).replace(/\u00a0/g, "");
}
