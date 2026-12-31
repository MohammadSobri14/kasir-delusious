# AGENTS — Panduan Operasional untuk AI Coding Agents

| Properti | Nilai |
| :--- | :--- |
| **Dokumen** | `AGENTS.md` |
| **Versi** | `1.0.0` |
| **Target Pembaca** | AI Coding Agents (Gemini CLI, Claude Code, Cursor, Windsurf, Copilot Workspace) |
| **Bahasa UI Aplikasi** | Bahasa Indonesia (ramah pengguna UMKM/keluarga) |
| **Bahasa Kode & Identifier** | Bahasa Inggris (`snake_case` SQL/JSON, `camelCase` TypeScript, `PascalCase` Go exported/React) |

## 1. Misi & Konteks Cepat untuk Agent

Anda sedang membangun aplikasi web **Kasir (POS) & Laporan Laba Rugi** untuk bisnis keluarga yang menjual:
1. Makanan/minuman olahan (dimsum, tomyam, cireng, wonton, pangsit, es teh) -> tipe `fnb_recipe`
2. Es krim AICE berbagai varian -> tipe `reseller_sku`
3. Mainan anak yang jenisnya berubah-ubah -> tipe `dynamic_bucket` dan `ad_hoc`

**Tujuan utama:** Membuat pencatatan jualan cepat di HP (`< 15 detik/transaksi`) dan menghasilkan angka **Laba Rugi (P&L)** serta **Arus Kas (Cash Flow)** yang 100% akurat dengan memisahkan modal belanja stok, biaya operasional, waste, dan prive keluarga.

## 2. Urutan Baca Wajib Sebelum Menulis Kode

Sebelum membuat atau mengubah kode apa pun, AI agent **wajib** membaca dokumen berikut sesuai prioritas:

| Urutan | File | Fokus Informasi yang Diambil |
| :--- | :--- | :--- |
| 1 | `RULES.md` | Larangan keras (`FIN-01` s.d. `QA-03`), aturan tipe uang `BIGINT`, RBAC, dan ACID |
| 2 | `PRD.md` | Kebutuhan fitur (`FR-01` s.d. `FR-06`), formula bisnis (`BR-01` s.d. `BR-06`), dan Acceptance Criteria |
| 3 | `ARCHITECTURE.md` | Struktur folder, skema SQL PostgreSQL, dan kontrak JSON REST API `/api/v1` |
| 4 | `DESIGN.md` | Design tokens, layout halaman mobile-first, komponen UI, dan alur interaksi POS |

## 3. Pembagian Spesialisasi Agent (Agent Roles)

Jika proyek dikerjakan secara modular atau dengan multi-agent, ikuti batas tanggung jawab berikut:

### A. Database & Migration Agent
- **Tanggung Jawab:** Menulis file migrasi SQL di `apps/api/migrations/`, seed data kategori awal (`Makanan & Minuman`, `Es Krim AICE`, `Mainan`), serta indeks performa.
- **Batasan:** Jangan pernah menggunakan tipe `FLOAT`/`REAL` untuk harga atau biaya. Pastikan semua foreign key dan `CHECK` constraint sesuai `ARCHITECTURE.md`.

### B. Backend Agent (Go / Rust)
- **Tanggung Jawab:** Mengimplementasikan middleware JWT Supabase, RBAC (`owner` vs `cashier`), handler REST API, service transaksi ACID, kalkulasi WAC, dan agregasi laporan P&L/Cash Flow.
- **Batasan:** Dilarang mempercayai kalkulasi total dari Frontend (`BE-01`). Wajib menulis unit test untuk `BR-01` hingga `BR-06`.

### C. Frontend Agent (Next.js)
- **Tanggung Jawab:** Membangun halaman PWA mobile-first (`/pos`, `/purchases`, `/expenses`, `/reports`, `/closing`, `/products`) menggunakan Tailwind CSS, shadcn/ui, TanStack Query, dan Zustand.
- **Batasan:** Dilarang memanggil mutasi database langsung lewat Supabase Client (`FE-02`). Wajib menerapkan proteksi double-submit + `X-Idempotency-Key` (`FE-04`).

### D. QA & Verification Agent
- **Tanggung Jawab:** Memverifikasi semua Acceptance Criteria (`AC-POS-01` s.d. `AC-VOID-01`), menjalankan unit test backend, type-check frontend, dan menguji skenario edge case (stok 0, transaksi void, mainan `ad_hoc` tanpa modal awal, tutup kasir selisih).

## 4. Urutan Implementasi yang Direkomendasikan (Execution Plan)

AI agent wajib mengerjakan fitur secara bertahap agar setiap langkah dapat diuji secara independen:

1. **Tahap 1 — Fondasi DB & Auth:** Jalankan migrasi `0001_init.sql` ke Supabase, seed 3 kategori utama, dan bangun middleware verifikasi JWT + RBAC di Backend.
2. **Tahap 2 — Katalog Produk 3 Mode:** Implementasikan API & UI CRUD produk (`fnb_recipe`, `reseller_sku`, `dynamic_bucket`) termasuk filter kategori dan arsip item.
3. **Tahap 3 — Belanja Modal (Stock-In) & WAC:** Implementasikan `POST /api/v1/purchases` dengan upload nota ke Supabase Storage serta kalkulasi otomatis WAC dan potongan kas jika bersumber dari `cash_drawer`.
4. **Tahap 4 — Kasir Cepat (POS) & Void:** Implementasikan halaman `/pos` (mobile-first), Zustand cart store, dukungan `+ Mainan Custom` (`ad_hoc`), `POST /api/v1/sales` (ACID + snapshot HPP), dan `POST /api/v1/sales/:id/void`.
5. **Tahap 5 — OPEX, Waste, Prive & Tutup Kasir:** Implementasikan `POST /api/v1/expenses`, `POST /api/v1/stock-adjustments`, dan alur Buka/Tutup Kasir harian.
6. **Tahap 6 — Dashboard Laba Rugi & Arus Kas:** Implementasikan `GET /api/v1/reports/pnl`, `GET /api/v1/reports/cashflow`, grafik Recharts per kategori, dan ekspor CSV.

## 5. Perintah Standar Pengembangan (CLI Commands)

### Frontend (`apps/web`)
```bash
npm install
npm run dev          # Jalankan server lokal Next.js (port 3000)
npm run typecheck    # Validasi TypeScript strict
npm run lint         # ESLint check
npm run build        # Verifikasi production build
```

### Backend Go (`apps/api` — Pilihan Utama)
```bash
go mod tidy
sqlc generate        # Generate type-safe Go queries dari SQL
go run ./cmd/server  # Jalankan server API (port 8080)
go test ./... -v     # Jalankan seluruh unit test (wajib hijau)
```

### Backend Rust (`apps/api` — Jika Memilih Alternatif Rust)
```bash
cargo check
cargo run
cargo test
```

## 6. Checklist Wajib Sebelum Agent Menyatakan Tugas Selesai

Sebelum menutup satu tugas atau pull request, AI agent **wajib** memverifikasi daftar berikut:

- [ ] Tidak ada tipe data `FLOAT` atau `DOUBLE` untuk nilai Rupiah di SQL, Backend, maupun Frontend.
- [ ] Seluruh transaksi penjualan menyimpan `unit_cogs_snapshot` dan `unit_price_snapshot`.
- [ ] Pengeluaran `prive` terpisah dari perhitungan `net_profit`.
- [ ] Endpoint `POST` finansial mendukung header `X-Idempotency-Key`.
- [ ] Role `cashier` mendapatkan HTTP `403 Forbidden` jika mencoba mengakses `/api/v1/reports/*` atau `POST /api/v1/sales/:id/void`.
- [ ] Seluruh label UI, pesan error, dan konfirmasi menggunakan bahasa Indonesia yang jelas dan singkat.
- [ ] `npm run typecheck && npm run build` (Frontend) serta `go test ./...` / `cargo test` (Backend) lulus tanpa error.
