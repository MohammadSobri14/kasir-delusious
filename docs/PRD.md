# PRD — Aplikasi Web Kasir & Laba Rugi Bisnis Keluarga

| Properti | Nilai |
| :--- | :--- |
| **Dokumen** | `PRD.md` (Product Requirements Document) |
| **Versi** | `1.0.0` |
| **Status** | `Ready for Implementation` |
| **Tanggal** | `2026-12-31` |
| **Target Stack** | Next.js (Frontend), Go / Rust (Backend), Supabase PostgreSQL (Database, Auth, Storage) |
| **Dokumen Terkait** | `ARCHITECTURE.md`, `RULES.md`, `AGENTS.md`, `DESIGN.md` |

## 1. Ringkasan Produk & Konteks Bisnis

Aplikasi web berbasis *mobile-first* (PWA) ini dibangun untuk membantu bisnis keluarga yang menjual tiga kategori produk dengan karakteristik modal yang berbeda:

1. **Makanan & Minuman Olahan (`fnb_recipe`):** Dimsum, tomyam, cireng, wonton, pangsit, dan es teh. Modal berasal dari bahan baku curah, kemasan, dan bahan penolong.
2. **Barang Jadi / Reseller (`reseller_sku`):** Es krim AICE berbagai varian rasa. Dibeli per karton/dus dari agen dengan harga relatif stabil dan dijual satuan per pcs.
3. **Produk Dinamis (`dynamic_bucket` / `ad_hoc`):** Mainan anak yang jenis, bentuk, dan harga modalnya berubah-ubah setiap kali kulakan.

### Masalah yang Diselesaikan
- Pemilik tidak mengetahui **laba bersih aktual** karena uang keluar belanja bahan (untuk stok beberapa hari) tercampur dengan omzet harian.
- Produk mainan yang terus berganti membuat aplikasi kasir berbasis SKU tetap terasa merepotkan dan akhirnya ditinggalkan.
- Biaya kecil (gas, minyak, plastik, es batu), barang rusak/basi/lumer (*waste*), serta konsumsi keluarga atau pengambilan uang kas pribadi (*prive*) tidak tercatat, menyebabkan selisih kas tidak terlacak.

## 2. Persona & Hak Akses (RBAC)

| Role | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| `owner` | Pemilik / pengelola keuangan keluarga | Akses penuh: POS, Belanja Modal, Pengeluaran/Prive/Waste, Laporan P&L & Cash Flow, Tutup Kasir, Void Transaksi, Kelola Produk & HPP |
| `cashier` | Penjaga warung / anggota keluarga di meja kasir | Terbatas: POS (Kasir), Riwayat Transaksi Hari Ini, Catat Pengeluaran Kecil/Waste, Buka & Tutup Kasir. **Tidak** melihat total modal dan laba bersih bulanan |

## 3. Spesifikasi Fungsional (Functional Requirements)

### FR-01: Manajemen Produk 3 Mode
Sistem wajib mendukung tiga model produk dalam satu katalog terpadu:

- **Mode 1 — Olahan / Batch (`fnb_recipe`):**
  - Mendukung penetapan HPP melalui **Batch Produksi** (contoh: total belanja bahan cireng Rp100.000 menghasilkan 50 porsi -> HPP = Rp2.000/porsi) atau **Resep/BOM** berbasis tabel `ingredients` dan `product_recipes`.
  - Pembaruan HPP hanya berlaku untuk transaksi mendatang; transaksi lama tidak berubah.
- **Mode 2 — Reseller / AICE (`reseller_sku`):**
  - Pembelian dalam satuan karton/dus otomatis dikonversi ke stok pcs.
  - HPP per pcs dihitung menggunakan **Weighted Average Cost (WAC)** saat stok baru masuk dengan harga berbeda.
  - Menyediakan batas peringatan stok menipis (`low_stock_threshold`).
- **Mode 3 — Mainan Dinamis (`dynamic_bucket` dan `ad_hoc`):**
  - **`dynamic_bucket` (Keranjang Harga):** Item generik seperti `Mainan Rp2.000`, `Mainan Rp5.000`, `Mainan Rp10.000`. Saat kulakan borongan, sistem memperbarui HPP rata-rata dan kuota stok tier tersebut tanpa input nama tiap mainan.
  - **`ad_hoc` (Quick-Item):** Kasir dapat menambah mainan satuan langsung dari layar POS dengan mengisi nama singkat (opsional), harga jual, dan estimasi modal (opsional, bisa dilengkapi Owner kemudian). Item yang habis dapat diarsipkan (`is_active = false`).

### FR-02: Pencatatan Belanja Modal / Kulakan (Stock-In)
- Input tanggal belanja, nama supplier/pasar, sumber dana (`cash_drawer`, `personal_capital`, `bank`), daftar item/bahan, jumlah, total biaya, dan unggah foto nota ke Supabase Storage.
- Jika `funding_source = cash_drawer`, saldo kas laci hari itu otomatis berkurang.
- Jika `funding_source = personal_capital`, dicatat sebagai suntikan modal luar agar tidak merusak rekonsiliasi laci kasir.

### FR-03: Kasir Cepat (Point of Sale / POS)
- Grid produk responsif dikelompokkan berdasarkan tab kategori: `Semua`, `Makanan & Minuman`, `Es Krim AICE`, `Mainan`.
- Mendukung pencarian cepat, tombol tambah/kurang kuantitas (`+`/`-`), dan tombol `+ Mainan Custom`.
- Metode pembayaran: `cash` (dengan hitung otomatis kembalian), `qris`, dan `transfer`.
- Pembatalan transaksi (`void`) hanya untuk `owner`, wajib menyertakan alasan, dan mengembalikan stok secara atomik.

### FR-04: Biaya Operasional, Waste & Prive
- **Operasional (`operational`):** Gas LPG, minyak goreng, plastik, saus, listrik, transportasi. Mengurangi Laba Bersih.
- **Waste (`waste`):** Makanan basi/jatuh, es krim AICE lumer/rusak. Mengurangi stok dan dicatat sebagai beban pengurang Laba Bersih sebesar nilai HPP barang tersebut.
- **Prive (`prive`):** Pengambilan uang kas untuk keperluan rumah tangga atau konsumsi produk oleh keluarga sendiri. Mengurangi kas/stok, tetapi **dipisahkan** dari beban operasional agar laporan laba bisnis tetap objektif.

### FR-05: Laporan Laba Rugi (P&L) & Arus Kas (Cash Flow)
- Filter periode: `Hari Ini`, `7 Hari Terakhir`, `Bulan Ini`, dan `Rentang Kustom`.
- Menampilkan kartu KPI: Omzet, Total HPP, Laba Kotor, Biaya Operasional + Waste, Laba Bersih, dan Margin Laba (%).
- Menampilkan breakdown Omzet vs Laba Bersih per kategori (`Makanan & Minuman`, `Es Krim AICE`, `Mainan`).
- Menampilkan tab terpisah **Arus Kas** (Uang Masuk Tunai/QRIS vs Uang Keluar Kulakan/OPEX/Prive).
- Mendukung ekspor data ke format CSV.

### FR-06: Buka & Tutup Kasir Harian (Daily Cash Closing)
- Pagi hari: input modal awal laci (`opening_cash`).
- Malam hari: input total uang fisik laci (`actual_cash`).
- Sistem menghitung `expected_cash` dan `variance` secara otomatis serta menyimpan catatan selisih.

## 4. Aturan Bisnis & Formula Finansial (Business Rules)

| ID | Nama Aturan | Formula / Ketentuan Eksak |
| :--- | :--- | :--- |
| `BR-01` | **Laba Kotor (Gross Profit)** | `total_revenue - total_cogs` (hanya dari transaksi berstatus `completed`) |
| `BR-02` | **Laba Bersih (Net Profit)** | `gross_profit - total_operational_expenses - total_waste_cost` (Prive **tidak** mengurangi Laba Bersih) |
| `BR-03` | **Margin Laba (%)** | `(net_profit / total_revenue) * 100` (bernilai `0` jika `total_revenue == 0`) |
| `BR-04` | **Weighted Average Cost (WAC)** | `((old_stock * old_cogs) + (bought_qty * unit_cost)) / (old_stock + bought_qty)` dibulatkan ke Rupiah terdekat (`ROUND_HALF_UP`) |
| `BR-05` | **Snapshot HPP Historis** | Setiap baris di `sale_items` wajib menyalin `current_cogs` saat transaksi berlangsung ke `unit_cogs_snapshot` |
| `BR-06` | **Rekonsiliasi Kas Harian** | `expected_cash = opening_cash + cash_sales_total - cash_drawer_purchases - cash_drawer_expenses` dan `variance = actual_cash - expected_cash` |

## 5. Kriteria Penerimaan (Acceptance Criteria)

1. **AC-POS-01:** Saat kasir menyelesaikan transaksi 2 Dimsum + 1 AICE Mochi + 1 Mainan Rp5.000 dengan metode Tunai, stok ketiga produk berkurang sesuai jumlah terjual, `sale_items` menyimpan snapshot HPP masing-masing, dan total omzet serta laba langsung muncul di Dashboard P&L dalam `< 1` detik.
2. **AC-TOY-01:** Owner dapat mencatat belanja borongan 20 pcs mainan senilai Rp60.000 ke dalam tier `Mainan Rp5.000` dalam waktu `< 60` detik, dan sistem otomatis memperbarui stok `+20` serta HPP menjadi Rp3.000/pcs (atau WAC jika masih ada sisa stok).
3. **AC-PNL-01:** Jika hari ini Owner belanja bahan baku Rp300.000 (untuk 3 hari) dan hanya terjual 10 porsi dengan total HPP Rp50.000 serta omzet Rp100.000, maka Laporan **Laba Rugi** menampilkan Laba Kotor **+Rp50.000**, sedangkan Laporan **Arus Kas** menampilkan Arus Kas Bersih **-Rp200.000**.
4. **AC-PRIVE-01:** Jika anggota keluarga mengambil uang kas Rp50.000 bertipe `prive`, saldo kas laci berkurang Rp50.000 pada Tutup Kasir, tetapi Laba Bersih usaha tidak berkurang.
5. **AC-VOID-01:** Pembatalan transaksi oleh `owner` mengubah status menjadi `voided`, mengembalikan stok produk, dan langsung mengeluarkan nilai transaksi dari perhitungan P&L dan Kas Harian.

## 6. Ruang Lingkup MVP vs Fase Lanjutan

| Kategori | Fase 1 (MVP) | Fase 2 (Lanjutan) |
| :--- | :--- | :--- |
| **Produk & Stok** | 3 mode produk, WAC otomatis, alert stok menipis | Barcode scanner HP, resep multi-level otomatis |
| **Kasir (POS)** | Tunai, QRIS/Transfer manual, kalkulator kembalian, void | Cetak struk thermal Bluetooth, integrasi QRIS dinamis |
| **Keuangan** | P&L, Arus Kas, OPEX/Waste/Prive, Tutup Kasir, Ekspor CSV | Laporan tren bulanan komparatif, prediksi restok otomatis |
| **Operasional** | Single outlet, 2 role (`owner`, `cashier`), PWA | Multi-outlet, manajemen shift karyawan |

## 7. Metrik Keberhasilan (KPI)

- **Kecepatan Transaksi:** Input 1 transaksi (1–5 item) selesai dalam `< 15 detik`.
- **Adopsi Pencatatan:** Minimal `90%` hari jualan memiliki catatan Tutup Kasir lengkap pada bulan pertama.
- **Akurasi Kas:** Selisih kas fisik vs sistem (`|variance|`) `< 2%` dari total omzet harian.
