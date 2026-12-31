# ARCHITECTURE — Arsitektur Teknis, Database & Kontrak API

| Properti | Nilai |
| :--- | :--- |
| **Dokumen** | `ARCHITECTURE.md` |
| **Versi** | `1.0.0` |
| **Status** | `Approved Architecture` |
| **Stack Utama** | Next.js 15 (App Router) + Go 1.23 (Fiber + pgx + sqlc) + Supabase (PostgreSQL 15, Auth, Storage) |
| **Alternatif Backend** | Rust (Axum + SQLx + `rust_decimal`) — kontrak API dan skema DB tetap 100% identik |

## 1. Gambaran Arsitektur Sistem

Sistem menggunakan arsitektur **Decoupled Client-Server** dengan pemisahan tanggung jawab yang tegas:

1. **Frontend (`apps/web` — Next.js):** Menangani tampilan mobile-first (PWA), state keranjang kasir lokal (Zustand), caching query (TanStack Query), dan autentikasi sesi pengguna melalui Supabase Auth Client. Frontend **tidak pernah** menulis mutasi finansial/stok langsung ke database.
2. **Backend API (`apps/api` — Go / Rust):** Satu-satunya *source of truth* untuk logika bisnis, kalkulasi HPP/WAC, validasi stok, transaksi ACID, agregasi laporan P&L/Cash Flow, dan otorisasi berbasis role (RBAC).
3. **Database, Auth & Storage (Supabase):**
   - **PostgreSQL:** Penyimpanan data relasional dengan transaksi ACID ketat.
   - **Supabase Auth:** Penerbit JWT (`access_token`) yang diverifikasi oleh middleware Backend.
   - **Supabase Storage:** Bucket privat `receipts` untuk foto nota belanja kulakan.

### Alur Permintaan (Request Flow)
1. Pengguna login di Next.js via Supabase Auth dan memperoleh JWT.
2. Next.js mengirim permintaan HTTP ke Backend API (`/api/v1/...`) dengan header `Authorization: Bearer <jwt>` (serta `X-Idempotency-Key: <uuid>` untuk operasi `POST` mutasi).
3. Middleware Backend memverifikasi signature JWT Supabase, mengekstrak `user_id`, lalu memeriksa `role` (`owner` atau `cashier`) dari tabel `users`.
4. Handler Backend mengeksekusi transaksi SQL ACID ke PostgreSQL (via `pgx` di Go atau `sqlx` di Rust) dan mengembalikan respons JSON terstandar.

## 2. Pemilihan Backend: Go (Utama) vs Rust (Alternatif)

| Komponen | Implementasi Go (Direkomendasikan) | Implementasi Rust (Alternatif) |
| :--- | :--- | :--- |
| **HTTP Router** | `gofiber/fiber/v2` atau `go-chi/chi/v5` | `axum` + `tower-http` |
| **Database Driver** | `jackc/pgx/v5` + `sqlc` (type-safe SQL) | `sqlx` (compile-time checked SQL) |
| **Tipe Moneter** | `int64` (satuan Rupiah bulat) | `i64` (satuan Rupiah bulat) |
| **Validasi Payload** | `go-playground/validator/v10` | `validator` + `serde` |
| **Alasan Pilihan** | Waktu bangun MVP jauh lebih cepat, kompilasi instan, memori `< 30MB` | Strict type safety, cocok jika developer sudah mahir Rust |

## 3. Struktur Direktori Monorepo

```text
family-pos/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── RULES.md
│   ├── AGENTS.md
│   └── DESIGN.md
├── apps/
│   ├── web/                          # Next.js 15 App Router (TypeScript)
│   │   ├── src/
│   │   │   ├── app/                  # Routes: /pos, /purchases, /expenses, /reports, /closing, /products
│   │   │   ├── components/           # UI components (shadcn/ui + domain components)
│   │   │   ├── hooks/                # TanStack Query hooks
│   │   │   ├── stores/               # Zustand stores (posCartStore)
│   │   │   ├── lib/                  # API client, Supabase client, formatRupiah
│   │   │   └── types/                # Shared TypeScript interfaces (mirror API contracts)
│   │   └── public/                   # PWA manifest & icons
│   └── api/                          # Go Backend (atau Rust jika memilih alternatif)
│       ├── cmd/server/main.go        # Entry point
│       ├── internal/
│       │   ├── config/               # Env loader
│       │   ├── middleware/           # Supabase JWT auth, RBAC, Idempotency, CORS
│       │   ├── domain/               # Entities & business calculation logic (WAC, P&L)
│       │   ├── repository/           # sqlc generated queries & DB tx manager
│       │   ├── service/              # Use-case orchestration (ACID transactions)
│       │   └── handler/              # HTTP REST handlers
│       └── migrations/               # SQL migration files (0001_init.sql, dst.)
└── docker-compose.yml
```

## 4. Skema Database PostgreSQL (Supabase)

Seluruh nilai moneter menggunakan `BIGINT` (Rupiah bulat, tanpa desimal). Semua timestamp menggunakan `TIMESTAMPTZ` (disimpan UTC, dirender `Asia/Jakarta` / `WIB` di frontend).

```sql
-- 1. Profil Pengguna & Role (sinkron dengan auth.users Supabase)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'cashier')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Kategori Produk
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Produk Lintas 3 Tipe (F&B, AICE, Mainan Dinamis)
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES public.categories(id),
    name TEXT NOT NULL,
    product_type TEXT NOT NULL CHECK (
        product_type IN ('fnb_recipe', 'reseller_sku', 'dynamic_bucket', 'ad_hoc')
    ),
    selling_price BIGINT NOT NULL CHECK (selling_price >= 0),
    current_cogs BIGINT NOT NULL DEFAULT 0 CHECK (current_cogs >= 0),
    stock_qty INT NOT NULL DEFAULT 0,
    low_stock_threshold INT NOT NULL DEFAULT 5,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bahan Baku F&B (Opsional untuk mode BOM detail)
CREATE TABLE public.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    unit TEXT NOT NULL CHECK (unit IN ('gram', 'ml', 'pcs')),
    current_unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    stock_qty NUMERIC(12, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Resep Produk F&B (BOM)
CREATE TABLE public.product_recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES public.ingredients(id),
    qty_required NUMERIC(12, 2) NOT NULL CHECK (qty_required > 0),
    UNIQUE (product_id, ingredient_id)
);

-- 6. Belanja Modal / Kulakan (Header)
CREATE TABLE public.purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id),
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    supplier_name TEXT NOT NULL,
    funding_source TEXT NOT NULL CHECK (
        funding_source IN ('cash_drawer', 'personal_capital', 'bank')
    ),
    total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
    receipt_image_url TEXT,
    notes TEXT,
    idempotency_key UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Detail Belanja Modal (Update Stok & WAC)
CREATE TABLE public.purchase_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_id UUID NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id),
    ingredient_id UUID REFERENCES public.ingredients(id),
    item_label TEXT NOT NULL,
    qty_bought NUMERIC(12, 2) NOT NULL CHECK (qty_bought > 0),
    unit_cost BIGINT NOT NULL CHECK (unit_cost >= 0),
    subtotal BIGINT NOT NULL CHECK (subtotal >= 0)
);

-- 8. Penjualan / Transaksi POS (Header)
CREATE TABLE public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL UNIQUE,
    cashier_id UUID NOT NULL REFERENCES public.users(id),
    sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    total_revenue BIGINT NOT NULL CHECK (total_revenue >= 0),
    total_cogs BIGINT NOT NULL CHECK (total_cogs >= 0),
    total_profit BIGINT NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'qris', 'transfer')),
    cash_received BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'voided')),
    void_reason TEXT,
    voided_by UUID REFERENCES public.users(id),
    idempotency_key UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Detail Item Terjual (Snapshot HPP Historis)
CREATE TABLE public.sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id),
    category_id UUID NOT NULL REFERENCES public.categories(id),
    item_name_snapshot TEXT NOT NULL,
    qty INT NOT NULL CHECK (qty > 0),
    unit_price_snapshot BIGINT NOT NULL CHECK (unit_price_snapshot >= 0),
    unit_cogs_snapshot BIGINT NOT NULL CHECK (unit_cogs_snapshot >= 0),
    subtotal_revenue BIGINT NOT NULL CHECK (subtotal_revenue >= 0),
    subtotal_cogs BIGINT NOT NULL CHECK (subtotal_cogs >= 0)
);

-- 10. Pengeluaran Operasional, Waste & Prive
CREATE TABLE public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id),
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expense_type TEXT NOT NULL CHECK (expense_type IN ('operational', 'prive', 'waste')),
    category_label TEXT NOT NULL,
    funding_source TEXT NOT NULL CHECK (funding_source IN ('cash_drawer', 'bank', 'stock_loss')),
    amount BIGINT NOT NULL CHECK (amount >= 0),
    notes TEXT,
    idempotency_key UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Log Penyesuaian Stok (Rusak, Lumer, Konsumsi Keluarga, Opname)
CREATE TABLE public.stock_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id),
    user_id UUID NOT NULL REFERENCES public.users(id),
    qty_change INT NOT NULL,
    reason TEXT NOT NULL CHECK (reason IN ('waste', 'personal_use', 'opname_correction')),
    cost_impact BIGINT NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Tutup Kasir Harian
CREATE TABLE public.daily_closings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    closing_date DATE NOT NULL UNIQUE,
    opened_by UUID NOT NULL REFERENCES public.users(id),
    closed_by UUID REFERENCES public.users(id),
    opening_cash BIGINT NOT NULL CHECK (opening_cash >= 0),
    expected_cash BIGINT,
    actual_cash BIGINT,
    variance BIGINT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    notes TEXT,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ
);

-- Indeks Performa Query Laporan
CREATE INDEX idx_sales_date_status ON public.sales (sale_date, status);
CREATE INDEX idx_sale_items_category ON public.sale_items (category_id);
CREATE INDEX idx_purchases_date ON public.purchases (purchase_date);
CREATE INDEX idx_expenses_date_type ON public.expenses (expense_date, expense_type);
```

## 5. Kontrak REST API (`/api/v1`)

### Format Respons Standar
Semua endpoint mengembalikan amplop JSON yang konsisten:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2026-12-31T07:30:00Z"
  }
}
```

Format error standar:

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Stok AICE Mochi tidak mencukupi untuk transaksi ini."
  }
}
```

### Daftar Endpoint Utama

| Method | Path | Role | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | `owner`, `cashier` | List produk aktif (filter: `category_id`, `product_type`, `q`) |
| `POST` | `/api/v1/products` | `owner` | Tambah produk baru (3 mode) |
| `PATCH` | `/api/v1/products/:id` | `owner` | Update harga jual, HPP batch, stok threshold, atau arsipkan |
| `POST` | `/api/v1/purchases` | `owner` | Catat kulakan/belanja bahan, update stok & WAC secara atomik |
| `POST` | `/api/v1/sales` | `owner`, `cashier` | Buat transaksi POS (mendukung item katalog & `ad_hoc` mainan) |
| `POST` | `/api/v1/sales/:id/void` | `owner` | Batalkan transaksi dan kembalikan stok |
| `POST` | `/api/v1/expenses` | `owner`, `cashier` | Catat OPEX, Waste, atau Prive |
| `POST` | `/api/v1/stock-adjustments` | `owner`, `cashier` | Catat barang rusak/lumer atau dikonsumsi keluarga |
| `POST` | `/api/v1/daily-closings/open` | `owner`, `cashier` | Buka kasir dengan `opening_cash` |
| `POST` | `/api/v1/daily-closings/close` | `owner`, `cashier` | Tutup kasir dengan `actual_cash` dan hitung `variance` |
| `GET` | `/api/v1/reports/pnl` | `owner` | Laporan P&L (`start_date`, `end_date`) + breakdown kategori |
| `GET` | `/api/v1/reports/cashflow` | `owner` | Laporan Arus Kas (`start_date`, `end_date`) |
| `GET` | `/api/v1/reports/export` | `owner` | Unduh CSV laporan (`start_date`, `end_date`, `type=pnl\|cashflow`) |

### Contoh Payload `POST /api/v1/sales`
Header wajib: `Authorization: Bearer <jwt>` dan `X-Idempotency-Key: <uuid-v4>`.

```json
{
  "payment_method": "cash",
  "cash_received": 50000,
  "items": [
    {
      "product_id": "uuid-dimsum-ayam",
      "qty": 2
    },
    {
      "product_id": null,
      "category_id": "uuid-kategori-mainan",
      "ad_hoc_name": "Mainan Robot Mini",
      "unit_price": 12000,
      "unit_cogs": 7500,
      "qty": 1
    }
  ]
}
```

## 6. Strategi Keamanan, Idempotency & Deployment

- **Idempotency:** Endpoint `POST /sales`, `POST /purchases`, dan `POST /expenses` wajib memeriksa `idempotency_key`. Jika kunci yang sama dikirim ulang (misalnya akibat double-tap saat sinyal 4G warung melambat), server mengembalikan respons transaksi yang sudah tersimpan tanpa membuat duplikat.
- **Database Transaction:** Seluruh operasi `POST /sales` dan `POST /purchases` wajib berjalan di dalam `BEGIN ... COMMIT` dengan `SELECT ... FOR UPDATE` pada baris `products` yang terlibat untuk mencegah *race condition* stok.
- **Deployment Rekomendasi:**
  - Frontend Next.js -> Vercel (region `sin1` / Singapura).
  - Backend Go/Rust -> Fly.io atau Railway (region Singapura).
  - Database & Storage -> Supabase (region `ap-southeast-1` / Singapura) untuk latensi terendah dari Indonesia.
