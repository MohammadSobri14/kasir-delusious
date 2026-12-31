# Kedai Delusious POS

Aplikasi web kasir (POS) dan pencatatan laba rugi berbasis *mobile-first* untuk bisnis keluarga **Kedai Delusious**. Dirancang untuk memisahkan **omzet**, **laba bersih**, **arus kas**, dan **pengambilan pribadi (*prive*)** secara akurat lintas tiga kategori produk yang berbeda.

## Masalah yang Diselesaikan

- **Laba bersih tercampur belanja stok:** Belanja bahan baku untuk beberapa hari tidak lagi langsung dianggap sebagai kerugian hari itu.
- **Produk mainan yang selalu berubah:** Mendukung *keranjang harga* (`Mainan Rp2.000`, `Rp5.000`, `Rp10.000`) dan input *ad-hoc* langsung dari layar kasir tanpa perlu input SKU satu per satu.
- **Biaya kecil, waste, & prive tidak terlacak:** Gas, plastik, barang rusak/lumer (*waste*), dan uang kas yang diambil untuk kebutuhan rumah tangga (*prive*) dicatat terpisah agar laporan bisnis tetap objektif.

## Fitur Utama

- **Manajemen Produk 3 Mode:**
  - `fnb_recipe` — Makanan & minuman olahan (Dimsum, tomyam, cireng, wonton, pangsit, es teh) dengan HPP batch/resep.
  - `reseller_sku` — Barang jadi (Es krim AICE) dengan konversi karton ke pcs dan hitung **Weighted Average Cost (WAC)** otomatis.
  - `dynamic_bucket` & `ad_hoc` — Mainan anak dinamis berdasarkan tier harga atau input cepat dari kasir.
- **Kasir Cepat (POS):** Grid responsif mobile-first, tab kategori, pencarian instan, metode pembayaran Tunai (hitung kembalian otomatis), QRIS, Transfer, serta proteksi *double-submit* dengan `X-Idempotency-Key`.
- **Belanja Modal / Kulakan (Stock-In):** Pilihan sumber dana (`cash_drawer`, `personal_capital`, `bank`), pembaruan stok & HPP otomatis, dan unggah foto nota ke Supabase Storage.
- **Biaya Operasional, Waste & Prive:** Pemisahan tegas antara beban operasional, barang rusak/basi, dan pengambilan pribadi.
- **Laporan Laba Rugi (P&L) & Arus Kas:** Filter periode, rincian omzet vs laba per kategori, dan ekspor CSV.
- **Buka & Tutup Kasir Harian:** Rekonsiliasi modal awal, `expected_cash`, uang fisik (`actual_cash`), dan selisih (`variance`).
- **Hak Akses (RBAC):** Dua peran — `owner` (akses penuh) dan `cashier` (kasir, riwayat harian, tutup kasir, catat biaya kecil/waste).

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, TanStack Query, Zustand, Recharts |
| **Backend API** | Go, Fiber v3, `pgx/v5`, `golang-jwt/jwt/v5` |
| **Database & Auth** | Supabase (PostgreSQL, Supabase Auth JWT, Supabase Storage) |

## Struktur Direktori

```text
kasir-delusious/
├── apps/
│   ├── api/                  # Backend REST API (Go + Fiber v3 + pgx/v5)
│   │   ├── cmd/server/       # Entry point server (main.go)
│   │   └── internal/
│   │       └── middleware/   # Verifikasi JWT Supabase & RBAC
│   └── web/                  # Frontend (Next.js 16 App Router)
│       └── src/
│           ├── app/          # Halaman & layout
│           ├── components/   # Komponen UI (shadcn/ui)
│           └── lib/          # API client, Supabase client, utils
└── docs/                     # Dokumentasi produk, arsitektur & migrasi SQL
    ├── PRD.md
    ├── ARCHITECTURE.md
    ├── DESIGN.md
    ├── RULES.md
    ├── AGENTS.md
    ├── DEVELOPMENT_ROADMAP.md
    └── migrations/
        └── 0001_init.sql
```

## Cara Menjalankan Secara Lokal

### Prasyarat

- **Go** (sesuai versi di `apps/api/go.mod`)
- **Node.js** 20+ & **npm**
- Proyek **Supabase** aktif

### 1. Setup Database Supabase

Jalankan skema migrasi awal yang tersedia di [`docs/migrations/0001_init.sql`](docs/migrations/0001_init.sql) melalui **SQL Editor** di dashboard Supabase.

### 2. Jalankan Backend API (`apps/api`)

Buat file `apps/api/.env`:

```env
PORT=8080
DATABASE_URL=postgresql://postgres.<ref>:<password>@<region-pooler>.pooler.supabase.com:5432/postgres
SUPABASE_JWT_SECRET=<jwt-secret-dari-supabase>
CORS_ORIGINS=http://localhost:3000
TZ=Asia/Jakarta
```

> **Tips:** Gunakan mode **Session pooler** (port `5432`) dari dashboard Supabase. Jika password mengandung karakter spesial (misalnya `@`), lakukan URL-encode (`@` → `%40`).

Lalu jalankan server:

```bash
cd apps/api
go run ./cmd/server
```

Endpoint yang aktif saat ini:

- `GET http://localhost:8080/api/v1/health` — Cek status server & koneksi database
- `GET http://localhost:8080/api/v1/me` — Info pengguna terautentikasi (wajib header `Authorization: Bearer <token>`)

### 3. Jalankan Frontend (`apps/web`)

Buat file `apps/web/.env.local` berisi konfigurasi Supabase URL, Anon Key, dan URL API backend (`http://localhost:8080`), lalu jalankan:

```bash
cd apps/web
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

## Status Pengembangan

Proyek ini sedang dalam tahap pengembangan **MVP (Fase 1)** mengikuti urutan pada [`docs/DEVELOPMENT_ROADMAP.md`](docs/DEVELOPMENT_ROADMAP.md). Fondasi arsitektur, dokumentasi, skema database (`0001_init.sql`), dan koneksi awal Backend ↔ Supabase sudah siap.

## Dokumentasi

- [`docs/PRD.md`](docs/PRD.md) — Kebutuhan produk, aturan bisnis, & kriteria penerimaan
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Arsitektur teknis, skema DB, & kontrak API
- [`docs/DESIGN.md`](docs/DESIGN.md) — Panduan UI/UX & design tokens
- [`docs/RULES.md`](docs/RULES.md) — Aturan finansial, keamanan, & kualitas
- [`docs/DEVELOPMENT_ROADMAP.md`](docs/DEVELOPMENT_ROADMAP.md) — Tahapan implementasi fitur (`POS-01` s.d. `POS-11`)
