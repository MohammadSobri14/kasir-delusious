-- ============================================================================
-- Migration: 0001_init.sql
-- Project:   Aplikasi Web Kasir & Laba Rugi Bisnis Keluarga (F&B, AICE, Mainan)
-- Database:  Supabase / PostgreSQL 15+
-- Notes:
--   - Semua nilai moneter menggunakan BIGINT (Rupiah bulat, tanpa desimal).
--   - Semua timestamp menggunakan TIMESTAMPTZ (UTC di DB, Asia/Jakarta di UI).
--   - Jalankan di Supabase SQL Editor atau via Supabase CLI / golang-migrate.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Profil Pengguna & Role (sinkron dengan auth.users Supabase)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'cashier')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. Kategori Produk
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Produk Lintas 3 Tipe (F&B Olahan, Es Krim AICE, Mainan Dinamis)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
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

-- ----------------------------------------------------------------------------
-- 4. Bahan Baku F&B (Opsional untuk mode Resep / BOM detail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    unit TEXT NOT NULL CHECK (unit IN ('gram', 'ml', 'pcs')),
    current_unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_unit_cost >= 0),
    stock_qty NUMERIC(12, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. Resep Produk F&B (Bill of Materials)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES public.ingredients(id),
    qty_required NUMERIC(12, 2) NOT NULL CHECK (qty_required > 0),
    UNIQUE (product_id, ingredient_id)
);

-- ----------------------------------------------------------------------------
-- 6. Belanja Modal / Kulakan (Header)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.purchases (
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

-- ----------------------------------------------------------------------------
-- 7. Detail Belanja Modal (Update Stok & WAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.purchase_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_id UUID NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id),
    ingredient_id UUID REFERENCES public.ingredients(id),
    item_label TEXT NOT NULL,
    qty_bought NUMERIC(12, 2) NOT NULL CHECK (qty_bought > 0),
    unit_cost BIGINT NOT NULL CHECK (unit_cost >= 0),
    subtotal BIGINT NOT NULL CHECK (subtotal >= 0)
);

-- ----------------------------------------------------------------------------
-- 8. Penjualan / Transaksi POS (Header)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL UNIQUE,
    cashier_id UUID NOT NULL REFERENCES public.users(id),
    sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    total_revenue BIGINT NOT NULL CHECK (total_revenue >= 0),
    total_cogs BIGINT NOT NULL CHECK (total_cogs >= 0),
    total_profit BIGINT NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'qris', 'transfer')),
    cash_received BIGINT NOT NULL DEFAULT 0 CHECK (cash_received >= 0),
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'voided')),
    void_reason TEXT,
    voided_by UUID REFERENCES public.users(id),
    idempotency_key UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. Detail Item Terjual (Snapshot HPP Historis — Immutable)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sale_items (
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

-- ----------------------------------------------------------------------------
-- 10. Pengeluaran Operasional (OPEX), Waste & Prive
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expenses (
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

-- ----------------------------------------------------------------------------
-- 11. Log Penyesuaian Stok (Rusak, Lumer, Konsumsi Keluarga, Opname)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id),
    user_id UUID NOT NULL REFERENCES public.users(id),
    qty_change INT NOT NULL,
    reason TEXT NOT NULL CHECK (reason IN ('waste', 'personal_use', 'opname_correction')),
    cost_impact BIGINT NOT NULL DEFAULT 0 CHECK (cost_impact >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. Buka & Tutup Kasir Harian
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_closings (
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

-- ----------------------------------------------------------------------------
-- Trigger Otomatis updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ingredients_updated_at ON public.ingredients;
CREATE TRIGGER trg_ingredients_updated_at
    BEFORE UPDATE ON public.ingredients
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Indeks Performa Query Laporan & POS
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_category_active ON public.products (category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_sales_date_status ON public.sales (sale_date, status);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items (sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_category ON public.sale_items (category_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON public.purchases (purchase_date);
CREATE INDEX IF NOT EXISTS idx_expenses_date_type ON public.expenses (expense_date, expense_type);

-- ----------------------------------------------------------------------------
-- Aktifkan Row Level Security (RLS)
-- Catatan: Backend Go/Rust menggunakan koneksi DB/service role untuk logika bisnis.
-- Mengaktifkan RLS tanpa policy publik mencegah akses tulis langsung dari anon key.
-- ----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_closings ENABLE ROW LEVEL SECURITY;

-- Policy baca profil sendiri untuk Supabase Auth Client di Frontend
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
CREATE POLICY "Users can read own profile"
    ON public.users FOR SELECT
    USING (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- Seed Data Awal: 3 Kategori Utama + Contoh Produk (Sesuaikan Harga di Aplikasi)
-- ----------------------------------------------------------------------------
INSERT INTO public.categories (name, slug, sort_order) VALUES
    ('Makanan & Minuman', 'makanan-minuman', 1),
    ('Es Krim AICE', 'es-krim-aice', 2),
    ('Mainan', 'mainan', 3)
ON CONFLICT (slug) DO NOTHING;

-- Contoh produk awal (selling_price & current_cogs bernilai 0 sebagai placeholder
-- agar pemilik mengisi harga jual dan modal aktual sesuai kondisi warung)
INSERT INTO public.products (category_id, name, product_type, selling_price, current_cogs, stock_qty, low_stock_threshold)
SELECT c.id, p.name, p.product_type, p.selling_price, p.current_cogs, p.stock_qty, p.low_stock_threshold
FROM (VALUES
    ('makanan-minuman', 'Dimsum', 'fnb_recipe', 0, 0, 0, 10),
    ('makanan-minuman', 'Tomyam', 'fnb_recipe', 0, 0, 0, 5),
    ('makanan-minuman', 'Cireng', 'fnb_recipe', 0, 0, 0, 10),
    ('makanan-minuman', 'Wonton', 'fnb_recipe', 0, 0, 0, 10),
    ('makanan-minuman', 'Pangsit', 'fnb_recipe', 0, 0, 0, 10),
    ('makanan-minuman', 'Es Teh', 'fnb_recipe', 0, 0, 0, 20),
    ('es-krim-aice', 'AICE Mochi', 'reseller_sku', 0, 0, 0, 10),
    ('es-krim-aice', 'AICE Jagung', 'reseller_sku', 0, 0, 0, 10),
    ('es-krim-aice', 'AICE Semangka', 'reseller_sku', 0, 0, 0, 10),
    ('mainan', 'Mainan Rp2.000', 'dynamic_bucket', 2000, 0, 0, 5),
    ('mainan', 'Mainan Rp5.000', 'dynamic_bucket', 5000, 0, 0, 5),
    ('mainan', 'Mainan Rp10.000', 'dynamic_bucket', 10000, 0, 0, 5)
) AS p(category_slug, name, product_type, selling_price, current_cogs, stock_qty, low_stock_threshold)
JOIN public.categories c ON c.slug = p.category_slug
WHERE NOT EXISTS (
    SELECT 1 FROM public.products existing WHERE existing.name = p.name
);
