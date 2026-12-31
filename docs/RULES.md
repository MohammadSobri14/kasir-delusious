# RULES — Aturan Engineering, Finansial & Standar Kode

| Properti | Nilai |
| :--- | :--- |
| **Dokumen** | `RULES.md` (Aturan Wajib Developer & AI Coding Agent) |
| **Versi** | `1.0.0` |
| **Sifat** | `Mandatory / Non-Negotiable` |
| **Cakupan** | Logika Finansial, Backend (Go/Rust), Frontend (Next.js), Database (Supabase), Keamanan & Testing |

## 1. Aturan Finansial & Integritas Data (`FIN`)

| ID | Aturan | Detail Implementasi |
| :--- | :--- | :--- |
| `FIN-01` | **Dilarang menggunakan `FLOAT` untuk uang** | Semua nilai Rupiah wajib disimpan sebagai `BIGINT` di PostgreSQL, `int64` di Go, `i64` di Rust, dan `number` (integer tervalidasi) di TypeScript. |
| `FIN-02` | **HPP Historis Bersifat Immutable** | Dilarang menghitung laporan P&L masa lalu dengan men-JOIN `products.current_cogs`. Selalu gunakan `sale_items.unit_cogs_snapshot` dan `sale_items.subtotal_cogs`. |
| `FIN-03` | **Pemisahan Prive dari Laba Usaha** | Pengeluaran bertipe `prive` dan `stock_adjustments` bertipe `personal_use` **tidak boleh** dimasukkan ke perhitungan pengurang Laba Bersih (`net_profit`). Keduanya hanya memengaruhi Arus Kas dan Stok. |
| `FIN-04` | **Transaksi ACID Wajib** | Setiap mutasi yang menyentuh lebih dari 1 tabel (`sales` + `sale_items` + `products`, atau `purchases` + `purchase_items` + `products`) wajib dibungkus dalam satu DB transaction. Jika satu langkah gagal, seluruh transaksi wajib di-rollback. |
| `FIN-05` | **Transaksi Tidak Pernah Dihapus (No Hard Delete)** | Dilarang melakukan `DELETE` pada tabel `sales`, `purchases`, `expenses`, dan `daily_closings`. Untuk pembatalan penjualan, gunakan perubahan status menjadi `voided` disertai `void_reason` dan `voided_by`. |
| `FIN-06` | **Zona Waktu Konsisten** | Database menyimpan `TIMESTAMPTZ` dalam UTC. Seluruh agregasi harian (P&L harian, Tutup Kasir) wajib dikonversi ke zona waktu lokal bisnis (`Asia/Jakarta` / `UTC+7`) sebelum pengelompokan `DATE`. |

## 2. Aturan Backend — Go / Rust (`BE`)

- **`BE-01` (Single Source of Truth):** Kalkulasi `total_revenue`, `total_cogs`, `total_profit`, `WAC`, dan `expected_cash` **wajib** dilakukan di Backend. Jangan pernah mempercayai total harga atau HPP yang dikirim dari payload Frontend (kecuali untuk item `ad_hoc` mainan yang memang diinput manual).
- **`BE-02` (Verifikasi JWT & RBAC):** Setiap route di bawah `/api/v1/*` wajib melewati middleware verifikasi JWT Supabase. Endpoint laporan (`/reports/*`), manajemen produk (`POST/PATCH /products`), belanja (`POST /purchases`), dan pembatalan (`POST /sales/:id/void`) wajib memvalidasi `role == 'owner'`.
- **`BE-03` (Idempotency Wajib):** Endpoint `POST /sales`, `POST /purchases`, dan `POST /expenses` wajib menerima header `X-Idempotency-Key` (UUID v4) dan mengembalikan data yang sudah ada dengan HTTP `200`/`201` jika kunci tersebut sudah pernah diproses.
- **`BE-04` (Row-Level Locking untuk Stok):** Saat memotong atau menambah stok produk di dalam transaksi, gunakan `SELECT ... FROM products WHERE id = $1 FOR UPDATE` agar tidak terjadi bentrokan stok saat 2 perangkat transaksi bersamaan.
- **`BE-05` (Structured Error Response):** Dilarang membocorkan raw SQL error atau stack trace ke client. Petakan semua error ke format JSON standar (`{ success: false, error: { code, message } }`) dengan HTTP status code yang tepat (`400`, `401`, `403`, `404`, `409`, `422`, `500`).
- **`BE-06` (Parameterized Queries Only):** Dilarang keras menggabungkan string SQL secara manual (cegah SQL Injection). Gunakan `sqlc` / `pgx` placeholder (`$1`, `$2`) di Go atau `sqlx::query!` di Rust.

## 3. Aturan Frontend — Next.js (`FE`)

- **`FE-01` (Strict TypeScript):** Aktifkan `"strict": true` di `tsconfig.json`. Dilarang menggunakan tipe `any` tanpa alasan terdokumentasi.
- **`FE-02` (No Direct Financial DB Writes):** Frontend hanya boleh memanggil Supabase SDK untuk **Auth** (`signIn`, `signOut`, `getSession`) dan **Storage** (unggah foto nota). Semua pembacaan/penulisan data bisnis wajib melalui Backend REST API.
- **`FE-03` (Format Rupiah Terpusat):** Gunakan satu fungsi utilitas `formatRupiah(amount: number)` menggunakan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`.
- **`FE-04` (Proteksi Double-Submit):** Setiap tombol aksi finansial ("Bayar", "Simpan Belanja", "Tutup Kasir") wajib segera masuk state `disabled` / `loading` saat diklik dan menyertakan `X-Idempotency-Key` yang dihasilkan per percobaan form.
- **`FE-05` (Mobile-First Touch Targets):** Seluruh tombol interaktif di halaman POS minimal berukuran `44x44px` agar nyaman digunakan di layar HP oleh penjaga warung.
- **`FE-06` (Server vs Client Components):** Gunakan React Server Components secara default; tambahkan `'use client'` hanya pada komponen interaktif (keranjang POS, form input, grafik Recharts).

## 4. Aturan Database & Keamanan Supabase (`DB`)

- **`DB-01` (Migrasi Terversi):** Semua perubahan skema tabel wajib ditulis dalam file migrasi SQL berurutan (`0001_init.sql`, `0002_...sql`). Dilarang mengubah skema produksi secara manual lewat dashboard tanpa file migrasi.
- **`DB-02` (Rahasia Lingkungan):** `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, dan `SUPABASE_JWT_SECRET` hanya boleh berada di environment Backend. Di Frontend (`NEXT_PUBLIC_*`), hanya boleh mengekspos `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `NEXT_PUBLIC_API_URL`.
- **`DB-03` (Bucket Storage Privat):** Bucket `receipts` wajib diatur sebagai **Private Bucket**. Akses foto nota menggunakan *signed URL* berbatas waktu.

## 5. Aturan Testing & Kualitas Kode (`QA`)

- **`QA-01` (Unit Test Wajib untuk Logika Finansial):** Wajib memiliki automated unit test yang mencakup:
  1. Perhitungan WAC saat restok dengan harga baru.
  2. Perhitungan Laba Kotor, Laba Bersih, dan Margin (%) dengan kombinasi OPEX, Waste, dan Prive.
  3. Perhitungan Rekonsiliasi Tutup Kasir (`expected_cash` dan `variance`).
  4. Pembatalan transaksi (`void`) yang mengembalikan stok dan mengeluarkan nilai dari P&L.
- **`QA-02` (Konvensi Commit):** Gunakan format Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).
- **`QA-03` (Larangan Silent Failure):** Setiap error API pada Frontend wajib menampilkan umpan balik visual yang jelas (toast/alert dalam bahasa Indonesia yang mudah dipahami keluarga, bukan pesan teknis mentah).
