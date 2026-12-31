# DESIGN — Panduan UI/UX & Design System (Mobile-First Warung POS)

| Properti | Nilai | 
| ----- | ----- | 
| **Dokumen** | `DESIGN.md` | 
| **Versi** | `1.0.0` | 
| **Pendekatan** | Mobile-First PWA (`360px`–`430px` primary, responsive hingga desktop `1280px+`) | 
| **Komponen Dasar** | Tailwind CSS + shadcn/ui + Lucide Icons + Recharts | 
| **Prinsip Utama** | Cepat dioperasikan 1 tangan saat warung ramai, kontras tinggi, bahasa Indonesia sehari-hari | 

## 1. Prinsip Desain (Design Principles)

1. **Speed Over Complexity:** Halaman Kasir (`/pos`) adalah halaman utama saat aplikasi dibuka. Menambah item ke keranjang cukup **1 ketukan (tap)** pada kartu produk.

2. **Thumb-Friendly Ergonomics:** Semua tombol utama (Bayar, Tambah Item, Navigasi Bawah) ditempatkan di area jangkauan ibu jari (*bottom zone*) dengan ukuran target sentuh minimal `44x44px` (`h-11` atau `h-12`).

3. **Visual Clarity untuk Angka Uang:** Semua angka Rupiah menggunakan `tabular-nums` (`font-variant-numeric: tabular-nums`) agar digit sejajar rapi saat dibandingkan di laporan Laba Rugi.

4. **Pemisahan Warna Semantik yang Jelas:** Pengguna dapat membedakan dalam sekilas antara **Laba/Masuk (Hijau)**, **Modal/Keluar (Oranye/Merah)**, dan **Prive/Netral (Biru/Abu-abu)**.

## 2. Design Tokens

### 2.1 Palet Warna (Light Mode — Default Warung Terang)

| Token | Hex | Kegunaan | 
| ----- | ----- | ----- | 
| `--color-bg` | `#F8FAFC` | Latar belakang utama halaman (Slate 50) | 
| `--color-surface` | `#FFFFFF` | Kartu produk, panel ringkasan, modal/drawer | 
| `--color-border` | `#E2E8F0` | Garis tepi kartu dan pemisah tabel (Slate 200) | 
| `--color-text-primary` | `#0F172A` | Teks utama, nama produk, nominal uang (Slate 900) | 
| `--color-text-muted` | `#64748B` | Label sekunder, timestamp, keterangan (Slate 500) | 
| `--color-primary` | `#0D9488` | Aksi utama, tombol Bayar, tab aktif (Teal 600) | 
| `--color-primary-hover` | `#0F766E` | Hover aksi utama (Teal 700) | 
| `--color-profit` | `#16A34A` | Laba positif, kas klop, stok aman (Green 600) | 
| `--color-warning` | `#D97706` | Peringatan stok menipis, selisih kas ringan (Amber 600) | 
| `--color-danger` | `#DC2626` | Rugi, waste/rusak, void transaksi, hapus item (Red 600) | 
| `--color-info` | `#2563EB` | Pembayaran QRIS/Transfer, catatan Prive (Blue 600) | 

### 2.2 Warna Badge Kategori Produk

| Kategori | Background | Text | Ikon Lucide | 
| ----- | ----- | ----- | ----- | 
| **Makanan & Minuman** | `#FEF3C7` (Amber 100) | `#92400E` (Amber 800) | `UtensilsCrossed` | 
| **Es Krim AICE** | `#DBEAFE` (Blue 100) | `#1E40AF` (Blue 800) | `IceCreamCone` | 
| **Mainan** | `#F3E8FF` (Purple 100) | `#6B21A8` (Purple 800) | `Gamepad2` | 

### 2.3 Tipografi & Spacing

* **Font Family:** `Plus Jakarta Sans` atau `Inter` (bersih, sangat terbaca untuk angka di layar HP).

* **Skala Teks:**

  * Judul Halaman: `20px` (`text-xl font-bold`)

  * Angka KPI Utama (Laba/Omzet): `24px`–`28px` (`text-2xl font-bold tabular-nums`)

  * Nama Produk di Kartu POS: `14px` (`text-sm font-semibold line-clamp-2`)

  * Harga Produk di Kartu POS: `15px` (`text-base font-bold text-teal-700 tabular-nums`)

  * Label / Helper: `12px` (`text-xs text-slate-500`)

* **Border Radius:** Kartu `12px` (`rounded-xl`), Tombol `10px` (`rounded-lg`), Badge `9999px` (`rounded-full`).

## 3. Struktur Navigasi

### Mobile (`< 768px`) — Bottom Navigation Bar

Maksimal 4–5 item navigasi bawah yang selalu terlihat:

| Tab | Ikon | Route | Akses Role | 
| ----- | ----- | ----- | ----- | 
| **Kasir** | `ShoppingBag` | `/pos` | `owner`, `cashier` | 
| **Catat** | `PlusCircle` | `/expenses` (sub-tab: Belanja Modal, OPEX, Waste/Prive) | `owner`, `cashier` (Belanja Modal khusus `owner`) | 
| **Produk** | `Package` | `/products` | `owner` | 
| **Laporan** | `BarChart3` | `/reports` | `owner` | 
| **Kasir Harian** | `Wallet` | `/closing` | `owner`, `cashier` | 

### Desktop (`>= 768px`)

Sidebar tetap di sebelah kiri (`240px`) + area kerja utama yang lebar. Pada halaman `/pos` desktop, daftar produk tampil di sisi kiri (`65%` lebar) dan panel keranjang + pembayaran tampil permanen di sisi kanan (`35%` lebar).

## 4. Rancangan Layar Utama (Screen Specifications)

### 4.1 Halaman Kasir (`/pos`)

* **Header Atas:** Status kasir hari ini (badge hijau `Kasir Buka` atau kuning `Belum Input Modal Awal`), kolom pencarian instan, dan tombol cepat `+ Mainan Custom`.

* **Bar Kategori (Horizontal Scroll Pills):** `Semua` | `Makanan & Minuman` | `Es Krim AICE` | `Mainan`.

* **Grid Produk:** 2 kolom di mobile, 3–4 kolom di tablet/desktop. Setiap kartu menampilkan:

  * Badge kategori kecil + indikator stok di pojok kanan atas (merah/kuning jika stok `<= low_stock_threshold`).

  * Nama produk (maksimal 2 baris).

  * Harga jual tebal (`Rp5.000`).

  * Badge jumlah di keranjang (lingkaran hijau di pojok jika item sudah dipilih).

* **Sticky Bottom Cart Bar (Mobile):** Muncul otomatis saat keranjang `>= 1` item. Menampilkan `"3 item • Rp22.000"` di kiri dan tombol `"Bayar ->"` di kanan.

* **Payment Bottom Sheet / Drawer:**

  * Daftar item di keranjang dengan tombol `-` / `+` dan hapus.

  * Pilihan metode bayar: `Tunai` | `QRIS` | `Transfer`.

  * Jika `Tunai`: tombol nominal cepat (`Uang Pas`, `Rp10.000`, `Rp20.000`, `Rp50.000`, `Rp100.000`) + input manual + tampilan besar **Kembalian**.

  * Tombol CTA besar penuh: `"Selesaikan Transaksi"`.

### 4.2 Modal `+ Mainan Custom` (Ad-Hoc Flow)

Dirancang agar kasir bisa mencatat mainan baru yang belum ada di katalog dalam `< 10 detik`:

* Field 1: **Harga Jual (Wajib)** — input angka cepat.

* Field 2: **Nama Mainan (Opsional)** — default otomatis `"Mainan Lainnya"` jika dikosongkan.

* Field 3: **Estimasi Modal / HPP (Opsional)** — bisa diisi langsung atau dibiarkan `0` untuk dilengkapi Owner nanti (ditandai badge `"Modal belum diisi"` di laporan).

### 4.3 Halaman Belanja Modal (`/purchases` — Khusus Owner)

* Pilihan sumber dana berbentuk segmented toggle: `Kas Warung` vs `Modal Pribadi` vs `Transfer Bank`.

* Input Nama Toko/Pasar + tombol kamera/unggah **Foto Nota**.

* Daftar item belanja: mendukung pilih produk yang ada (misal: `Es Krim AICE Mochi` -> input `1 Karton = 40 pcs`, total `Rp100.000` -> preview otomatis `Modal baru: Rp2.500/pcs`) atau pilih tier `Mainan Rp5.000` -> input `20 pcs`, total `Rp60.000` -> preview `Modal: Rp3.000/pcs`.

### 4.4 Halaman Dashboard Laba Rugi & Arus Kas (`/reports` — Khusus Owner)

* **Filter Periode Atas:** `Hari Ini` | `7 Hari` | `Bulan Ini` | `Pilih Tanggal` + tombol `Ekspor CSV`.

* **Tab Utama:** `Laba Rugi (Untung/Rugi)` | `Arus Kas (Uang Masuk/Keluar)`.

* **Tab Laba Rugi:**

  * **Hero Card Laba Bersih:** Nominal besar berwarna hijau (jika untung) atau merah (jika rugi), dilengkapi persentase Margin Laba dan perbandingan dengan periode sebelumnya.

  * **Grid 4 Kartu Ringkas (2x2):** `Omzet`, `Modal Terjual (HPP)`, `Laba Kotor`, `Biaya Ops & Waste`.

  * **Grafik Batang Komparatif (Recharts):** Perbandingan Omzet vs Laba Bersih untuk `Makanan & Minuman`, `Es Krim AICE`, dan `Mainan`.

  * **Catatan Info Prive (Terpisah):** Banner biru informatif: *"Pengambilan pribadi (Prive) periode ini: Rp150.000 — tidak mengurangi angka laba usaha di atas."*

* **Tab Arus Kas:**

  * Ringkasan Uang Masuk (Tunai vs QRIS/Transfer) dikurangi Uang Keluar (Kulakan dari Kas, OPEX, Prive) sehingga pemilik langsung paham mengapa uang di laci bisa berbeda dengan angka laba bersih.

### 4.5 Halaman Buka & Tutup Kasir (`/closing`)

* **State Belum Buka:** Form sederhana `"Masukkan Uang Modal Awal Laci Hari Ini"` (contoh: uang kembalian Rp200.000) + tombol `"Buka Kasir"`.

* **State Sedang Buka (Saat Malam / Tutup):**

  * Ringkasan otomatis: Modal Awal + Penjualan Tunai - Belanja dari Kas - Pengeluaran/Prive Kas = **Kas Seharusnya di Laci**.

  * Input besar: **Total Uang Fisik yang Dihitung**.

  * Indikator status real-time:

    * Hijau: `Klop (Selisih Rp0)`

    * Kuning/Merah: `Selisih Kurang Rp15.000` atau `Selisih Lebih Rp5.000` + kolom catatan wajib jika selisih `!= 0`.

## 5. State Antarmuka (UI States)

* **Loading State:** Gunakan *skeleton loader* yang sesuai bentuk kartu POS / KPI card (hindari spinner layar penuh yang memblokir).

* **Empty State:** Selalu tampilkan ilustrasi ikon ringan + 1 kalimat jelas + 1 tombol CTA (contoh: *"Belum ada transaksi hari ini. Mulai catat penjualan di halaman Kasir."*).

* **Error & Offline State:** Jika koneksi internet terputus, tampilkan banner tipis berwarna kuning di bagian atas layar: *"Koneksi terputus — pastikan internet aktif sebelum menekan Bayar."*

* **Success Feedback:** Toast singkat 2.5 detik di bagian atas layar (contoh: *"Transaksi Rp25.000 tersimpan! Kembalian: Rp5.000"*).