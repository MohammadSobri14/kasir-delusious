-- ============================================================================
-- Migration: 0002_auth_user_trigger.sql
-- Project:   Kedai Delusious POS
-- Purpose:
--   1. Memperketat policy RLS SELECT pada public.users agar menggunakan
--      `TO authenticated` dan subquery `(SELECT auth.uid())` (initPlan cache).
--   2. Menambahkan trigger aman pada auth.users agar setiap akun baru yang
--      dibuat di Supabase Auth otomatis memiliki baris di public.users dengan
--      role default 'cashier' (tidak pernah mempercayai raw_user_meta_data
--      untuk eskalasi ke 'owner').
--   3. Menyinkronkan akun auth.users yang sudah terlanjur dibuat sebelumnya
--      namun belum ada di public.users.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS private;

-- Perketat RLS SELECT policy pada public.users
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
CREATE POLICY "Users can read own profile"
    ON public.users
    FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = id);

-- Trigger function di schema private (tidak terekspos PostgREST Data API)
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_full_name TEXT;
BEGIN
    v_full_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');
    IF v_full_name IS NULL THEN
        v_full_name := COALESCE(NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''), 'Pengguna');
    END IF;

    INSERT INTO public.users (id, full_name, role, is_active)
    VALUES (NEW.id, v_full_name, 'cashier', TRUE)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_auth_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION private.handle_new_auth_user();

-- Backfill akun auth.users yang sudah ada namun belum terdaftar di public.users
INSERT INTO public.users (id, full_name, role, is_active)
SELECT
    au.id,
    COALESCE(
        NULLIF(TRIM(COALESCE(au.raw_user_meta_data ->> 'full_name', '')), ''),
        NULLIF(SPLIT_PART(COALESCE(au.email, ''), '@', 1), ''),
        'Pengguna'
    ),
    'cashier',
    TRUE
FROM auth.users au
WHERE NOT EXISTS (
    SELECT 1 FROM public.users pu WHERE pu.id = au.id
);

-- ============================================================================
-- Catatan Operasional:
-- Untuk menetapkan akun pemilik (owner), jalankan secara eksplisit di SQL Editor:
--   UPDATE public.users
--   SET role = 'owner', full_name = 'Pemilik Kedai'
--   WHERE id = '<UUID_USER_DARI_SUPABASE_AUTH>';
-- ============================================================================
