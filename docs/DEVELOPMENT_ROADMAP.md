# Development roadmap

Status per **2026-12-31**. Paket dokumentasi (`PRD.md`, `ARCHITECTURE.md`, `RULES.md`, `AGENTS.md`, `DESIGN.md`) dan skema migrasi awal (`0001_init.sql`) telah disetujui sebagai kontrak dasar. Implementasi fitur **POS-01** hingga **POS-11** beserta komponen UI bersama dikerjakan secara berurutan.

## Completed

| Item | Delivered |
| :--- | :--- |
| **POS-00** | Paket handoff & spesifikasi lengkap di `docs/` (`PRD.md`, `ARCHITECTURE.md`, `RULES.md`, `AGENTS.md`, `DESIGN.md`, `DEVELOPMENT_ROADMAP.md`) dan skema migrasi SQL Supabase (`docs/migrations/0001_init.sql`) |
| **POS-01** | Fondasi monorepo (`apps/web`, `apps/api`), migrasi `0001_init.sql` & `0002_auth_user_trigger.sql`, middleware JWT (`HS256` + `ES256` JWKS) + RBAC (`owner`, `cashier`), `GET /api/v1/health` & `GET /api/v1/me`, halaman `/login`, `src/proxy.ts`, API client + mapper error, serta App Shell responsif mobile bottom nav & desktop sidebar |

Sebanyak **13** operasi REST API `/api/v1` dan **6** rute utama Next.js dibangun dalam item berurutan di bawah ini.

## Remaining, in order

Setiap item adalah satu issue, satu branch, dan satu pull request (pecah jika terlalu besar). Status "Done" wajib memenuhi seluruh aturan finansial di `RULES.md` (`FIN-01` s.d. `QA-03`) serta unit test terkait.

| Item | Scope | Operations | Depends on |
| :--- | :--- | :--- | :--- |
| **POS-02** Katalog produk 3 mode | Halaman `/products` (Owner): daftar produk, filter kategori (`Makanan & Minuman`, `Es Krim AICE`, `Mainan`), tambah/edit/arsipkan produk tipe `fnb_recipe`, `reseller_sku`, dan `dynamic_bucket`, indikator stok menipis | `GET /api/v1/products`, `POST /api/v1/products`, `PATCH /api/v1/products/:id` | POS-01 |
| **POS-03** Belanja modal & WAC | Halaman `/purchases` (Owner): form belanja kulakan dengan pilihan sumber dana (`cash_drawer`, `personal_capital`, `bank`), konversi karton AICE ke pcs, input borongan tier mainan, kalkulasi otomatis Weighted Average Cost (WAC), unggah foto nota ke bucket privat `receipts` | `POST /api/v1/purchases`, Supabase Storage upload + signed URL | POS-02 |
| **POS-04** Kasir cepat (POS) & Mainan Custom | Halaman `/pos` mobile-first: grid 2 kolom, tab kategori, pencarian instan, Zustand cart store, sticky bottom cart bar, payment drawer (`Tunai` + nominal cepat + kembalian, `QRIS`, `Transfer`), modal `+ Mainan Custom` (`ad_hoc`), transaksi ACID + snapshot HPP + `X-Idempotency-Key` | `GET /api/v1/products`, `POST /api/v1/sales` | POS-02 |
| **POS-05** Riwayat transaksi & Void | Daftar transaksi harian (Owner & Kasir) + detail struk transaksi; aksi batalkan transaksi (`void`) khusus Owner dengan dialog alasan wajib, pengembalian stok atomik, dan audit log | `POST /api/v1/sales/:id/void` | POS-04 |
| **POS-06** Biaya operasional, Waste & Prive | Halaman `/expenses` (sub-tab OPEX, Waste/Rusak, Prive): catat pengeluaran harian (gas, minyak, plastik), penyesuaian stok barang rusak/lumer/dikonsumsi keluarga, serta pengambilan uang kas pribadi terpisah dari laba usaha | `POST /api/v1/expenses`, `POST /api/v1/stock-adjustments` | POS-02 |
| **POS-07** Buka & Tutup Kasir harian | Halaman `/closing`: input modal awal laci pagi (`opening_cash`), kalkulasi otomatis `expected_cash` malam hari, input uang fisik (`actual_cash`), hitung `variance` (Klop/Lebih/Kurang) dengan catatan wajib jika selisih `!= 0` | `POST /api/v1/daily-closings/open`, `POST /api/v1/daily-closings/close` | POS-03, POS-04, POS-06 |
| **POS-08** Dashboard Laba Rugi (P&L) | Halaman `/reports` tab Laba Rugi (Owner): filter periode (`Hari Ini`, `7 Hari`, `Bulan Ini`, kustom), hero card Laba Bersih & Margin %, 4 kartu KPI, grafik batang Recharts perbandingan Omzet vs Laba per kategori, banner info Prive terpisah | `GET /api/v1/reports/pnl` | POS-04, POS-05, POS-06 |
| **POS-09** Laporan Arus Kas & Ekspor CSV | Halaman `/reports` tab Arus Kas (Owner): ringkasan uang masuk Tunai/QRIS vs uang keluar Kulakan/OPEX/Prive, serta tombol unduh laporan periode dalam format CSV | `GET /api/v1/reports/cashflow`, `GET /api/v1/reports/export` | POS-08 |
| **POS-10** PWA & ketahanan sinyal warung | Manifest PWA agar bisa di-install ke Home Screen HP kasir, banner status offline/koneksi terputus, proteksi double-submit & retry aman berbasis `X-Idempotency-Key` | Client PWA + idempotency middleware check | POS-04, POS-07 |
| **POS-11** Integrasi, uji peran & hardening | Uji end-to-end dengan Supabase & backend asli untuk role `owner` dan `cashier`, verifikasi semua Acceptance Criteria (`AC-POS-01` s.d. `AC-VOID-01`), audit responsif layar `360px`–`1280px`, dan perbaikan temuan | Semua endpoint `/api/v1/*` | POS-01 s.d. POS-10 |

**POS-01** dan **POS-02** harus selesai lebih dulu karena menyediakan autentikasi, RBAC, dan model produk 3 tipe yang dipakai oleh seluruh fitur transaksi maupun laporan.

## Shared pieces to build on the way

Komponen bersama berikut dibangun langsung di dalam item roadmap pertama yang membutuhkannya (tidak dibuat terpisah di awal tanpa pemakai).

| Piece | First needed | Note |
| :--- | :--- | :--- |
| API client (`api()`) + generator `X-Idempotency-Key` + mapper error bahasa Indonesia | POS-01 | Menangani header Bearer JWT otomatis, memetakan kode error (`INSUFFICIENT_STOCK`, `FORBIDDEN`, `IDEMPOTENCY_CONFLICT`, `CASHIER_NOT_OPEN`) ke pesan ramah keluarga |
| `formatRupiah()` & komponen `CurrencyInput` | POS-02 | Wajib integer Rupiah (`BIGINT`), format `Rp15.000` dengan `tabular-nums`, tanpa angka desimal |
| `CategoryBadge` & `StockStatusBadge` | POS-02 | Menggunakan palet warna dan ikon Lucide sesuai `DESIGN.md` (`Makanan & Minuman`, `Es Krim AICE`, `Mainan`) |
| `ReceiptUploader` (Supabase Storage) | POS-03 | Kompresi ringan gambar di browser sebelum upload ke bucket privat `receipts` + preview via signed URL |
| `posCartStore` (Zustand) & `AdHocToyModal` | POS-04 | Menyimpan keranjang sementara di client dan alur tambah mainan cepat `< 10 detik` |
| `ConfirmReasonDialog` | POS-05 | Dipakai ulang di Void Transaksi (POS-05) dan Catatan Selisih Kas Tutup Kasir (POS-07); validasi minimal 5 karakter |
| `DateRangeFilter` + sinkronisasi query URL | POS-08 | Preset `Hari Ini`, `7 Hari`, `Bulan Ini`, dan rentang tanggal kustom (zona waktu `Asia/Jakarta`) |
| `CategoryProfitChart` (Recharts) | POS-08 | Grafik batang perbandingan Omzet vs Laba Bersih per kategori; responsif di layar mobile |

Perubahan pada kontrak API (`ARCHITECTURE.md`), aturan finansial (`RULES.md`), atau design tokens (`DESIGN.md`) wajib diperbarui di dokumen terkait sebelum merge.

## Waiting on others (not collaborator tasks)

| Item | Owner of the work |
| :--- | :--- |
| Pembuatan project Supabase (region Singapura `ap-southeast-1`) & bucket privat `receipts` | Pemilik / Admin Infrastruktur |
| Daftar awal menu F&B (dimsum, tomyam, cireng, wonton, pangsit, es teh), varian AICE, dan estimasi HPP awal | Keluarga / Pemilik Bisnis |
| Akun & deployment produksi (Vercel untuk Next.js, Fly.io / Railway untuk Backend Go/Rust) | Pemilik / Admin Infrastruktur |
| Uji coba operasional langsung di warung selama 3 hari pertama untuk validasi kemudahan kasir | Keluarga / Penjaga Warung |

## Never on this roadmap without a contract change

Multi-cabang / multi-outlet, manajemen penggajian karyawan (*payroll*), integrasi payment gateway QRIS dinamis otomatis, cetak struk thermal Bluetooth, akuntansi jurnal umum / neraca standar PSAK, dan penghapusan permanen (*hard delete*) data transaksi finansial.
