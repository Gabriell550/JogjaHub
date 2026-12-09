# AGENT.MD — PANDUAN KONTEKS & PROTOKOL PENGEMBANGAN JOGJAHUB

Dokumen ini adalah sumber kebenaran (*Single Source of Truth*) dan referensi konteks persisten bagi AI Agent (dan developer) dalam memelihara serta mengembangkan ekosistem **JogjaHub**.

---

## 1. Konteks Bisnis & PRD Ringkas

### 1.1 Latar Belakang & Problem Statement
Yogyakarta adalah kota pelajar dengan ribuan wisudawan per periode wisuda. Mahasiswa sering menghadapi:
1. Antrean dini hari tanpa kepastian untuk layanan kecantikan (MUA, salon, penataan rambut).
2. Ketiadaan kepastian ukuran/model busana wisuda di butik.
3. Kesulitan keluarga dari luar kota dalam mencari penginapan terdekat dari kampus.
4. Kebutuhan *gifting* (selempang, plakat, buket bunga, akrilik) yang terpisah-pisah.

**JogjaHub** adalah platform agregator mobile satu pintu yang mengintegrasikan tiga kategori utama:
- **Beauty & Style** (Salon, MUA, Butik)
- **Hotel / Penginapan**
- **Gifting** (Florist, Selempang, Plakat, Akrilik)

### 1.2 Aktor Sistem (Multi-Role)
1. **Customer** (Mahasiswa/Keluarga): Menjelajahi katalog, melihat lokasi vendor di peta, memilih slot waktu (termasuk slot dini hari), menyimulasikan pembayaran, melaporkan kendala, mengonfirmasi penerimaan, dan memberi ulasan.
2. **Vendor / Tenant**: Mendaftar, melengkapi profil bisnis & kategori layanan, mengelola katalog produk/layanan, mengelola jadwal/slot waktu, menerima atau menolak pesanan masuk, serta memantau omzet/performa.
3. **Admin**: Memverifikasi & *approve/reject* pendaftaran vendor baru, memantau transaksi, serta menangani pengaduan/kualitas layanan.

### 1.3 Batasan Ruang Lingkup MVP (3 Bulan)
- **IN-SCOPE**:
  - Autentikasi Multi-Role terpisah (`Customer`, `Vendor`, `Admin`).
  - Onboarding & Approval Vendor (`pending` $\rightarrow$ `approved` / `rejected`).
  - Kategori, Sub-kategori, dan Filter Spesifik.
  - Integrasi Peta Lokasi (pinpoint vendor DIY).
  - Sistem Pemesanan Berbasis Slot Waktu (*Time Slot Capacity* dengan pencegahan overbooking/race condition).
  - Manajemen Pesanan (Vendor: Konfirmasi/Tolak; Customer: List Booking & Batalkan).
  - Pembayaran demo melalui simulasi transfer bank, GoPay, atau DANA. Dana dilepas setelah konfirmasi penerimaan dan tersedianya tujuan pencairan.
- **OUT-OF-SCOPE (Jangan Diimplementasikan di MVP)**:
  - **Payment Gateway Otomatis** (Midtrans, Xendit, dll.): **Ditiadakan** untuk versi MVP.
  - **Multi-Bahasa & Multi-Mata Uang**: Hanya Bahasa Indonesia & Rupiah (IDR).
  - **Loyalty Program / Kupon Promo**: Ditunda ke versi pasca-MVP.

---

## 2. Arsitektur Teknis & Stack

### 2.1 Mobile App (`jogjahub-mobile`)
- **Framework**: React Native + Expo (Expo SDK 54 / React 19 / React Native 0.81).
- **Arsitektur Folder**: *Feature-Driven Architecture* (`src/features/{auth,customer,vendor,admin,shared}`).
- **Navigasi**: React Navigation v6 (`@react-navigation/native-stack`, `@react-navigation/bottom-tabs`).
- **State Management**: Redux Toolkit (`@reduxjs/toolkit`, `react-redux`).
- **Styling**: React Native `StyleSheet` murni dengan token desain konsisten (`src/constants/theme/`).
- **HTTP Client**: Axios (`src/api/client.ts`) dengan Interceptor Bearer Token Sanctum.
- **Penyimpanan Sesi**: `@react-native-async-storage/async-storage` (wajib persisten).

### 2.2 Backend (`jogjahub-backend`)
- **Framework**: PHP 8.3 + Laravel 12.x.
- **Database**: PostgreSQL (`DB_CONNECTION=pgsql`, database lokal `jogjahub_restore`) dengan migrasi indeks performa khusus pada kolom foreign key, filter, dan sorting.
- **Autentikasi API**: Laravel Sanctum (token-based).
- **Role RBAC**: `customer`, `tenant` (vendor), `admin`.
- **Fitur Kritis**: `lockForUpdate()` saat booking dan demo escrow untuk mencegah *race condition* slot dini hari; `Cache::remember()` dengan array murni (`->toArray()`) untuk `/categories` agar kompatibel dengan `serializable_classes => false` di Laravel 12.
- **Upload File**: Foto publik di `storage/app/public`, dokumen privat tenant (KTP/NIB/portofolio) di disk `local` (`storage/app/private`).

### 2.3 Web App (`jogjahub-web`)
- **Framework**: Next.js 16.3.6 (App Router + Turbopack), React 19.2.8, TypeScript 5, Tailwind CSS v4.
- **Design System**: Editorial hangat JogjaHub (`#FFF8F2` kanvas, `#FFFCF8` permukaan, `#FFF0E5` peach, `#A04100` terakota, `#FF6B00` aksen CTA, `#121C2A` tinta, `#5A4136` muted, font `Lexend` + `Inter` + `Playfair Display Italic`), ditambah 4 tema customer (`CustomerThemeProvider`).
- **HTTP Client & Cache**: `src/lib/api.ts` dengan Bearer token otomatis, in-flight request deduplication (mencegah GET kembar bersamaan), cache SWR ber-TTL per sesi yang otomatis dibersihkan saat mutasi (`POST`/`PUT`/`PATCH`/`DELETE`) atau login/logout, serta base URL `http://127.0.0.1:8000/api/v1` (menghindari jeda IPv6 `localhost` di Windows).
- **Zero-Dependency Motion & Chart**: Fisika pegas (`src/lib/motion.ts`), `WeightWave`, `ParallaxScroll`/`ParallaxMedia`, `ParallaxTicket`, `GetStartedButton`, `CapybaraLoader` (CSS Module), dan grafik SVG Area/Batang interaktif (`TenantStatChart.tsx`).

---

## 3. Peta Folder & Status Implementasi

```
JogjaHub/
├── agent.md                        # Panduan AI, workflow, dan riwayat pembaruan
├── prd-jogjahub.md                 # PRD utama
├── frontend-guideline-jogjahub.md  # Panduan frontend
├── backend-guideline-jogjahub.md   # Panduan backend
├── erd-diagram.md                  # Skema database relasional
├── Roadmap_Backend_JogjaHub.md     # Roadmap sprint backend
│
├── jogjahub-backend/               # REST API Laravel 12 + PostgreSQL
│   ├── app/Http/Controllers/Api/   # Controller per role (Customer, Tenant, Admin, Auth)
│   ├── app/Services/               # BookingService (slot locking) & DemoEscrowService
│   ├── routes/api.php              # Route API v1 (auth, categories, tenants, services, bookings, conversations)
│   └── database/migrations/        # Migrasi tabel & indeks performa PostgreSQL
│
├── jogjahub-web/                   # Aplikasi Web Next.js 16 (App Router + Tailwind CSS v4)
│   └── src/
│       ├── app/                    # Landing (/), (site)/services/[id], (auth), (customer)/dashboard (+chat), vendor (+statistics, +chat), admin
│       ├── components/             # animata/button, chat (ChatWorkspace), customer (CustomerShopHome), landing, motion (WeightWave, Parallax), shared (CapybaraLoader)
│       ├── features/               # auth, admin, booking, vendor (bookingStats, TenantStatChart, TenantStatisticsCards)
│       ├── hooks/                  # useAuth, useApiRequest (SWR cache), useUnreadChatCount
│       └── lib/                    # api.ts (dedup + SWR cache), chatApi.ts, motion.ts (spring physics), avatar.ts
│
└── jogjahub-mobile/                # Aplikasi Mobile React Native (Expo)
    └── src/
        ├── api/                    # authApi, vendorApi, bookingApi, categoryApi, timeSlotApi, uploadApi
        ├── components/             # Reusable UI (Button, Input, Card, Modal, EmptyState, SlotPicker)
        ├── constants/              # theme (colors, typography, spacing), config, categories
        ├── features/
        │   ├── auth/               # [STATUS: READY] Login, Register Customer & Vendor, Role Switching
        │   ├── vendor/             # [STATUS: ~75% READY] Dashboard, Listing/CRUD Service, Incoming Orders, Calendar
        │   ├── customer/           # [STATUS: GAP BESAR]
        │   │   ├── home/           # HomeScreen (UI ada, perlu integrasi dinamis & copywriting)
        │   │   ├── catalog/        # CatalogScreen (STUB: return null)
        │   │   ├── vendor-detail/  # VendorDetailScreen (STUB: return null)
        │   │   ├── booking/        # BookingScreen & BookingConfirmationScreen (UI ready)
        │   │   ├── my-bookings/    # MyBookingsScreen & BookingDetailScreen (STUB: return null)
        │   │   └── profile/        # CustomerProfileScreen (STUB: return null)
        │   ├── admin/              # [STATUS: STUB] PendingVendors, Monitoring, Dashboard (return null)
        │   └── shared/             # Notifications, Onboarding Splash
        ├── navigation/             # RootNavigator, CustomerStackNavigator/Tab, VendorTab/Stack, AdminTab
        ├── services/               # tokenStore (perlu AsyncStorage), mapService, fileUploadService
        ├── store/                  # Redux store & authSlice
        ├── types/                  # Type definitions (user, vendor, booking, payment)
        └── utils/                  # dateHelpers, formatCurrency, orderTracking, validators
```

---

## 4. STANDAR OPERASIONAL PROSEDUR (SOP) WORKFLOW PENGEMBANGAN

Setiap AI Agent atau developer yang bekerja pada repositori ini **WAJIB** mengikuti 4 tahap berikut secara berurutan:

```mermaid
flowchart LR
    A["1. Plan Mode<br>(Usulkan Rencana)"] --> B["2. Konfirmasi &<br>Push Git Issue"]
    B --> C["3. Execution Code<br>(Tulis/Ubah Kode)"]
    C --> D["4. Typecheck & Fix<br>(npm run typecheck)"]
    D --> E["5. Update agent.md<br>(Catat Changelog)"]
```

### Tahap 1: Plan Mode (Rencana Sebelum Koding)
- Analisis kebutuhan dan file yang akan diubah/dibuat.
- **JANGAN MENGUBAH KODE TERLEBIH DAHULU**.
- Jelaskan secara transparan kepada user:
  1. Latar belakang & tujuan perubahan.
  2. Daftar file yang akan ditambah/diubah/dihapus.
  3. Rincian logika atau UI yang akan diterapkan.
- Minta persetujuan user sebelum melangkah ke tahap berikutnya.

### Tahap 2: Push Issue ke GitHub
- Setelah rencana disepakati bersama user, buat GitHub Issue pada repositori `Gabriell550/JogjaHub` agar terdokumentasi dan dapat dilanjutkan oleh AI lain atau anggota tim.
- Format GitHub Issue:
  - **Judul**: `[Modul] Deskripsi Singkat Fitur/Fix` (contoh: `[Customer] Implementasi CatalogScreen dan Filter Sub-Kategori`)
  - **Deskripsi**: Penjelasan detail apa yang akan diubah dan tujuannya.
  - **Daftar File Terdampak**: Path file yang akan dimodifikasi atau dibuat baru.
  - **Checklist Kriteria Selesai (Definition of Done)**.
- Cara Pembuatan Issue:
  - Melalui GitHub CLI (`gh issue create`), REST API GitHub, atau link issue template.

### Tahap 3: Execution Code
- Mulai melakukan modifikasi file sesuai persetujuan.
- Ikuti standar desain dan arsitektur yang sudah ada:
  - Gunakan token tema dari `src/constants/theme` (`colors`, `typography`, `spacing`, `radius`).
  - Gunakan API instance dari `src/api/client.ts`.
  - Pastikan penamaan komponen dan file konsisten.
  - Jangan menambahkan library baru tanpa persetujuan.

### Tahap 4: Typecheck & Error Fixing
- Jalankan pemeriksaan TypeScript:
  ```bash
  cd jogjahub-mobile
  npm run typecheck
  ```
- Jika ditemukan error tipe data atau import, **langsung perbaiki (*fix it*)** sampai seluruh tipe valid.
- Pastikan tidak ada *breaking change* pada modul lain.

### Tahap 5: Update `agent.md`
- Catat pembaruan sistem atau perbaikan bug di tabel **Riwayat Perubahan & Bug Fixes** di bawah ini.

---

## 5. Riwayat Perubahan & Bug Fixes (Changelog)

| Tanggal | Modul | Deskripsi Perubahan / Bug Fix | Status | Issue Ref |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-09 | Performa Fetch Data & Fix Cache (Backend, DB, Web, Mobile) | Commit `eb33b4d5`: optimasi menyeluruh bottleneck fetch data di seluruh stack. **Backend:** eliminasi query N+1 `unread_count` di `Customer/ConversationController`, `Tenant/ConversationController`, dan `ConversationResource` memakai `withCount`; ubah hitung `AVG`/`COUNT` ulasan di `Customer/ServiceController@show` & `Tenant/ServiceController@show` dari pemuatan penuh ke RAM PHP menjadi agregasi SQL langsung; pangkas 8 query `COUNT(*)` di `Admin/DashboardController@summary` menjadi 3 query agregat; dukung `?per_page=` hingga 100 (default 15) pada `/tenant/bookings`, `/customer/bookings`, `/tenant/demo-earnings`, dan `/services` dengan `whereIn` terindeks; jalankan `DemoEscrowService::reconcile()` hanya pada `page=1` dengan eager-load `payment, service` di dalam lock; jaga lazy-load `payment` di `BookingResource::whatsappUrl()`. **Fix Bug Cache Laravel 12 (`categories.find is not a function`):** `CategoryController@index` sebelumnya menyimpan objek `Eloquent\Collection` di `Cache::remember`, yang ditolak oleh `serializable_classes => false` di Laravel 12 dan mengembalikan `__PHP_Incomplete_Class`; diperbaiki dengan menyimpan array murni (`->toArray()`) pada key `public:categories:v2` + `Cache-Control: public, max-age=60` serta guard `Array.isArray(...)` di `ServiceDiscovery.tsx` & `CustomerShopHome.tsx`. **Database PostgreSQL:** migrasi baru `2026_12_09_000001_add_performance_indexes.php` menambah 11 indeks (`tenant_profiles`, `services`, `subcategories`, `bookings`, `messages`, `conversations`, `payments`) dan berhasil dimigrasi (`126.96ms`). **Web & Mobile:** tambah in-flight request deduplication & cache SWR per sesi di `jogjahub-web/src/lib/api.ts` + `useApiRequest.ts` (auto-clear saat mutasi & login/logout), hapus polling ganda `unreadChat` antara `VendorLayout` dan `VendorDashboard` via `PortalProfileContext`, samakan endpoint shared `/tenant/bookings?page=1&per_page=100`, paralelisasi paginasi halaman tambahan di `bookingStats.ts`, `CustomerBookingsPage.tsx`, `jogjahub-mobile/src/api/bookingApi.ts`, `demoEscrowApi.ts`, dan `VendorDashboardScreen.tsx`, serta ganti `.env.local` dari `localhost` ke `127.0.0.1` untuk menghilangkan jeda fallback IPv6 Windows. Verifikasi: PHP syntax check 13 file 0 error, `artisan test --compact` **105/105 tests passed (552 assertions)**, cold & warm cache `/categories` terverifikasi list valid, `jogjahub-web` ESLint & `next build` (25/25 rute) 0 error, `jogjahub-mobile` `tsc --noEmit` 0 error. | Selesai | `eb33b4d5` |
| 2026-12-09 | Loading Screen Web (`jogjahub-web`) | Commit `77c5ad55`: menyeragamkan seluruh indikator tunggu fetch data di web agar sama dengan aplikasi mobile menggunakan animasi **Capybara Loading** (Uiverse.io by Novaxlo, MIT License). Dibuat `src/components/shared/CapybaraLoader.tsx` + `CapybaraLoader.module.css` (CSS Module terisolasi, ukuran `sm`/`md`/`lg`, `fullScreen`, `role="status"`, dan dukungan `prefers-reduced-motion`). Dipasang di `src/app/loading.tsx`, `Loading.tsx`, `OperationsUi.tsx` (`LoadingData`), `ServiceDiscovery.tsx`, `ServiceBookingPanel.tsx`, `CustomerDashboardShell.tsx`, `CustomerShopHome.tsx`, `CustomerBookingsPage.tsx`, `dashboard/profile/page.tsx`, `ChatWorkspace.tsx`, `vendor/layout.tsx`, `vendor/page.tsx`, `vendor/statistics/page.tsx`, `admin/layout.tsx`, `admin/page.tsx`, dan `admin/vendors/page.tsx`. Verifikasi: ESLint 0 error, `next build` 25/25 rute lulus, SSR smoke test mengonfirmasi `CAPY=True` dan HTTP 200 di `/`, `/dashboard`, `/vendor`, `/vendor/statistics`, dan `/admin`. | Selesai | `77c5ad55` |
| 2026-12-09 | Portal Tenant + Statistik & Beranda Customer + Chat Dua Arah (`jogjahub-web`) | Commit `94cc2437`: (1) **Beranda Customer Setelah Login (`/dashboard`)**: dibangun ulang di `CustomerShopHome.tsx` bergaya katalog visual modern (pita status atas, kolase kartu pratinjau melayang, pencarian pil terpusat, chip filter cepat, deretan kartu kategori mozaik 2x2, carousel kartu usaha penuh foto dengan 3 pratinjau mini & tombol chat cepat, serta mode hasil terfilter + paginasi) dengan sidebar kiri ramping yang dapat diperluas (`CustomerDashboardShell.tsx`). (2) **Chat Dua Arah Customer & Tenant**: dibuat `src/lib/chatApi.ts`, `src/hooks/useUnreadChatCount.ts`, dan ruang chat split-pane `src/components/chat/ChatWorkspace.tsx` untuk `/dashboard/chat` dan `/vendor/chat` yang terhubung langsung ke endpoint Sanctum backend (`/customer/conversations` & `/tenant/conversations`, daftar inbox + filter/cari, `+ Chat baru` pemilih tenant terverifikasi, polling hemat CPU saat tab aktif, auto `markRead`, badge unread di kedua sidebar, dan pintasan `Chat tenant` di `ServiceBookingPanel.tsx`). (3) **Redesign Portal Tenant (`/vendor`) & Statistik Sama Seperti Mobile (`/vendor/statistics`)**: shell `vendor/layout.tsx` diperbarui dengan sidebar berikon, top bar pencarian cepat (`Ctrl K` / `/`), tombol dropdown `Kelola toko`, tombol mata sembunyikan saldo global (`PortalProfileContext`), dan dropdown profil akun; halaman `/vendor` menampilkan kartu grafik utama + `Ringkasan Toko` (dana dicairkan/tertahan demo, layanan aktif, pesanan aktif, chat belum dibaca), proporsi status pesanan, dan layanan saya; halaman `/vendor/statistics` memporting persis logika WIB `bookingStats.ts` dari mobile (`Hari Ini`, `Minggu`, `Bulan`, `Tahun`) dengan 3 kartu metrik (`Total Pendapatan`, `Total Pesanan`, `Rata-rata per Pembayaran`), grafik interaktif Area/Batang (`TenantStatChart.tsx`, `TenantStatisticsCards.tsx`), dan tabel rincian per rentang waktu. Verifikasi: ESLint 0 error, `next build` 25/25 rute lulus, SSR smoke test HTTP 200 di seluruh rute customer & tenant. | Selesai | `94cc2437` |
| 2026-12-09 | Animasi Tombol CTA & Efek Parallax (`jogjahub-web`) | Commit `1e04743b`: (1) Membuat komponen tombol CTA reusable `src/components/animata/button/get-started-button.tsx` (adaptasi Animata "Get started button" dengan pergeseran gradien halus & panah ganda bergeser tanpa dependensi tambahan, 2 tone `light`/`dark` ber-kontras WCAG AA `5.80:1`-`8.20:1`, otomatis merender `<a>`/`<Link>`/`<button>`) dan dipasang pada CTA Hero (`Mulai cari layanan`) serta ajakan tenant (`Daftar sebagai tenant`) di `src/app/page.tsx`. (2) Membuat komponen scroll parallax teredam pegas `src/components/motion/Parallax.tsx` (`ParallaxScroll` & `ParallaxMedia` dengan bleed `14%` agar foto tidak pernah menampakkan celah tepi, berhenti otomatis saat scroll diam, skala `0.5x` di mobile, nonaktif pada `prefers-reduced-motion`) dan dipasang pada Hero (berjalan harmonis bersama kartu 3D `ParallaxTicket.tsx`), blok `#untuk-tenant`, `#cara-kerja`, footer `JOGJAHUB`, dan foto detail layanan `/services/[id]`. Verifikasi: ESLint 0 error, `next build` lulus, SSR HTTP 200. | Selesai | `1e04743b` |
| 2026-12-08 | Weight Wave & Penyelarasan Sistem Desain Web (`jogjahub-web`) | Commit `a3b85e65` & `e4c90714`: membangun ulang animasi tipografi **Weight Wave** dari Design Bookmark (`src/lib/motion.ts` & `src/components/motion/WeightWave.tsx`) dengan konstanta pegas asli (`260/22` huruf & `150/22` fokus, 4 sub-step per frame, respons pointer/sentuh, jeda otomatis di luar layar, tombol `Jeda animasi`/`Putar animasi`, dan kontras WCAG AA); menghubungkan pita kategori interaktif ke katalog (`LandingCatalogExperience.tsx` + `ServiceDiscovery.tsx` via `useImperativeHandle`); menambah fallback ramah saat API offline pada `/services/[id]`; serta menyelaraskan seluruh halaman lain (`(site)`, `(auth)`, `admin-login`, `(customer)`, `vendor`, `admin`, komponen UI & shared) ke sistem desain editorial hangat JogjaHub (`#FFF8F2`, `#FFFCF8`, `#FFF0E5`, `#A04100`, `#FF6B00`, `#121C2A`, motif anyaman `.jh-weave-band`). Verifikasi: WCAG AA contrast check lulus, 0 em dash, ESLint 0 error, `next build` lulus, SSR 9 rute HTTP 200. | Selesai | `e4c90714` |
| 2026-11-25 | Escrow pembayaran demo (Mobile & Backend) | Checkout dan konfirmasi penerimaan di aplikasi, status dana terpisah, Pendapatan tenant dengan tujuan pencairan yang disamarkan, dan Monitoring Escrow admin. Pencairan memakai satu catatan pembayaran per pesanan dan berjalan otomatis setelah syarat terpenuhi. | Implementasi selesai. Pengujian API lulus. Uji perangkat masih terbuka. | [Issue escrow pembayaran demo](issue-escrow-pembayaran-demo.md) |
| 2026-11-22 | Statistik Tenant (Mobile) | Kartu estimasi pendapatan memakai oranye utama JogjaHub. Stat card pada layar Statistik menggerakkan nominal, perubahan terhadap periode sebelumnya, grafik, dan indikator untuk empat pilihan periode. Dasbor memakai grafik animasi yang sama untuk Pendapatan Hari Ini. Animasi mengikuti spring DesignBookmark dan pengaturan Reduce Motion. Statistik masih memakai data contoh. | Implementasi selesai | - |
| 2026-11-11 | Customer Profile (Web) | Implementasi issue #83. Akar masalah lokal: `APP_URL=http://localhost` membentuk URL avatar tanpa port API `:8000`, dan `backend/public/storage` belum tersedia; file avatar ada di disk public. Kontrak `GET/POST /api/v1/customer/profile`, field multipart `avatar`, response `data.avatar_url`, bearer auth, dan batas 2 MB dikonfirmasi dari routes/controller/resource/tests backend. Setelah memperbaiki `APP_URL` dan membuat junction lokal `public/storage` ke disk public, endpoint tanpa sesi merespons 401 dan file avatar dapat diakses (200); response profil terautentikasi tidak diverifikasi karena tidak ada sesi customer untuk pengujian. `src/lib/avatar.ts` menyelesaikan path relatif ke `/storage/...` dan menormalkan origin same-host berdasarkan `NEXT_PUBLIC_API_URL` (URL eksternal valid tetap digunakan); halaman profil mempertahankan inisial serta menampilkan pesan saat URL/gambar gagal, memetakan error 401/403/404/500, dan mengembalikan tampilan foto lama jika upload gagal. `.env.example` dan `.env` lokal memakai `APP_URL=http://localhost:8000`. Untuk menjalankan: konfigurasi `APP_URL` ke origin backend yang dapat diakses browser, jalankan `php artisan storage:link`, login customer, periksa GET profil, unggah gambar ≤2 MB, lalu verifikasi setelah refresh dan login ulang. `npm run lint`, `tsc --noEmit`, dan `npm run build` lulus. Batasan: PHP CLI tidak tersedia untuk menjalankan `storage:link`; junction lokal dibuat sebagai pengganti, tetapi upload terautentikasi belum diuji. | Implementasi selesai (runtime terbatas) | #83 |
| 2026-11-02 | Tenant Profile (Mobile) | Implementasi issue #79: layar Edit Profil Tenant dipisahkan dari onboarding dan menampilkan Informasi Akun (nama/email read-only dari sesi) serta Informasi Bisnis, Kategori, dan Alamat/Lokasi. Field editable mengikuti `TenantProfileResource`/`UpdateProfileRequest`; telepon pemilik dan logo tidak ditambahkan karena kontrak tidak menyediakan keduanya. Data diambil dari `GET /tenant/profile` dan `GET /categories`, kategori memakai ID backend, koordinat response dinormalisasi dari `location`, lalu semua field editable dikirim lewat `PUT /tenant/profile` (`business_name`, `description`, `address`, `latitude`, `longitude`, `whatsapp_number`, `category_ids`). Response `data` memuat profil bisnis, alamat, lokasi, kategori, dan status. Validasi client mencakup field wajib, provinsi yang diizinkan, kategori, dan rentang koordinat backend; state loading/error/saving jelas, error server mempertahankan input, tombol batal/simpan tersedia, submit dikunci terhadap double tap, dan response terbaru disimpan ke Redux. Endpoint update mengembalikan status `pending`; aplikasi mengikuti status tersebut dan menampilkan alur menunggu approval. Berkas utama: `EditTenantProfileScreen.tsx`, `VendorProfileStackNavigator.tsx`, `vendorApi.ts`, `types/vendor.ts`, `VendorProfileScreen.tsx`, dan `RealCategoryMultiSelect.tsx`. `git diff --check` lolos. `npm run typecheck` masih melaporkan 17 diagnostic di file lain yang tidak tersentuh (MapPicker, StatusBar, listing, dan chat); tidak ada diagnostic pada file perubahan. Skrip lint tidak tersedia di `package.json`. Backend/API contract tidak diubah. | Selesai | #79 |
| 2026-11-01 | Web (Sidebar & Navigasi Customer) | Implementasi issue #78: `ServiceDiscovery` memakai full-bleed hanya pada landing page dan `w-full` pada dashboard agar tak meluber ke sidebar; sidebar customer kini sticky ber-z-index, menu dapat scroll mandiri, footer tidak terpotong, dan toggle desktop/tablet mengubah lebar antara 256/80 px dengan label/logo/nama ikut menyesuaikan. Logo footer dashboard menuju `/dashboard`; tombol kembali detail layanan memakai riwayat internal dan fallback dashboard untuk customer atau `/#layanan` untuk pengunjung; anchor Kategori Navbar/Footer diarahkan ke `#layanan`. Drawer mobile tetap menyediakan tombol tutup, backdrop, Escape, dan fokus keyboard. Admin/Tenant serta backend tidak diubah. | Selesai | #78 |
| 2026-11-01 | Web (Dashboard Customer) | Implementasi issue #77: shell customer kini memakai sidebar reusable (desktop penuh, tablet rail ikon, mobile drawer dengan Escape/backdrop/focus) dan active state route; menu hanya Home, Pesanan Saya, Riwayat, Profil, dan Keluar yang memiliki fungsi nyata. `/dashboard/orders` dan route baru `/dashboard/history` berbagi daftar booking `/customer/bookings` tanpa duplikasi data; karena endpoint tidak menyediakan filter, frontend membaca halaman API lalu memisahkan status resmi `pending`/`confirmed` sebagai aktif dan `cancelled` sebagai riwayat. Profil menampilkan nama/email/telepon dari sesi; Keluar menggunakan mekanisme `useAuth.logout`. Chat/notifikasi/pusat bantuan dihilangkan karena API/halaman belum tersedia; status selesai tidak tersedia pada enum backend. Backend dan autentikasi tidak diubah. | Selesai | #77 |
| 2026-11-01 | Web (Alamat Tenant) | Implementasi issue #76: sumber runtime error adalah `ServiceDiscovery` dan halaman detail layanan yang merender `tenant.address` langsung, padahal `TenantProfileResource` mengirim object alamat. Menambahkan tipe alamat sesuai backend (`street`, `city`, `province`, `postal_code`) dengan dukungan key `"Kode Pos"` pada data kompatibel, serta formatter reusable yang menerima object/string/null/undefined, mengabaikan field kosong, dan memakai fallback "Alamat belum tersedia". Kedua halaman layanan menggunakan formatter; tipe admin memakai tipe alamat bersama. Backend/API tidak diubah. | Selesai | #76 |
| 2026-10-29 | Auth (Web & Backend) | Implementasi issue #71: pisahkan registrasi web menjadi `/register/customer` dan `/register/tenant`; `/register` lama mengarahkan berdasarkan `role` (default Customer). UI mengikuti referensi dua panel dan responsif; field Customer mengikuti mobile/API (nama, email, password + konfirmasi wajib; nomor HP opsional). Tenant mencakup nama bisnis, kategori layanan (minimal satu), alamat opsional, koordinat usaha, email, nomor WhatsApp opsional, password/konfirmasi, KTP serta minimal salah satu NIB/portofolio. Kedua form memakai endpoint aktual `/auth/register/customer` dan `/auth/register/tenant`; tenant dikirim multipart dengan `categories[]`, latitude/longitude, dan dokumen. Backend tenant kini memvalidasi format/ukuran dokumen (KTP/NIB JPG/JPEG/PNG/PDF maks. 2 MB; portofolio maks. 5020 KB) serta menyimpan dokumen pada disk lokal privat. Tautan login/navigasi diperbarui, error API dan validasi inline ditangani, dan error summary menerima fokus. `bun run lint`, `bun run build`, `git diff --check`, serta pemeriksaan browser kedua route, validasi, redirect kompatibilitas dan overflow mobile lolos. Test PHPUnit untuk penyimpanan/batas ukuran dokumen ditambahkan tetapi belum dijalankan karena PHP/WSL tidak tersedia di lingkungan. | Selesai | #71 |
| 2026-10-28 | Listing (Mobile) | Implementasi redesign form tambah/edit layanan tenant (issue #67): form dibagi menjadi kartu Foto & Media, Informasi Dasar, Harga, Deskripsi, dan Status; kategori/subkategori dipilih melalui satu bottom sheet dari `GET /categories`; validasi inline memetakan kesalahan backend, scroll dan fokus ke field pertama yang salah; harga tampil berformat ribuan Rupiah dengan konversi terbilang dan saran nominal; tambah/hapus foto mendukung create dan edit (`photos[]`, `remove_photos[]`), batas 10 foto JPG/PNG/WebP maksimal 5 MB; sticky CTA memperhatikan safe area dan keyboard. Status aktif ditampilkan read-only karena backend belum menerima field tersebut. README mobile diperbarui. | Selesai | #67 |
| 2026-10-28 | Calendar (Mobile) | Penyempurnaan kalender tenant berdasarkan PR #65 (issue #66): header memakai token oranye `colors.primary` dengan teks/ikon kontras; tap pertama memilih tanggal, double-tap tanggal yang sama dalam 300 ms membuka form untuk tanggal itu tanpa auto-submit; `AddSlotModal` memakai lock untuk mencegah submit ganda dan validasi duplikasi. Tipe hotel diidentifikasi dari `service.subcategory.id` yang dicocokkan dengan subkategori pada `GET /categories` di kategori `Penginapan`; input Jam Mulai/Jam Selesai hanya tampil untuk hotel. Karena `StoreTimeSlotRequest` backend tetap mewajibkan `start_time` dan `end_time` untuk semua layanan, layanan non-hotel menyembunyikan input tetapi mengirim default yang sudah ada (`08:00`–`09:00`); API tidak diubah. README mobile diperbarui. `git diff --check` lolos; `tsc --noEmit` masih memiliki 17 diagnostic di file lain, tidak ada diagnostic pada file kalender yang diubah. | Selesai | #66 |
| 2026-10-23 | Mobile & Backend (Registrasi Ulang Tenant Rejected) | Implementasi issue #59: pengajuan ulang tenant rejected kini memakai **form registrasi awal** (`RegisterVendorScreen` mode `resubmit`) — bukan `VendorOnboardingScreen`. Mobile: banner "Catatan Revisi dari Admin" tetap tampil, data lama (nama bisnis, kategori, alamat, koordinat, email, WhatsApp) ditampilkan read-only tanpa diisi ulang, hanya bagian unggah dokumen (KTP/NIB/Portofolio) yang interaktif, tombol "Simpan & Ajukan Ulang" memanggil hook baru `useResubmit` → `vendorApi.resubmitProfile` → `POST /tenant/profile/resubmit`; sukses → `setTenantStatusPending()` + reset ke `PendingApprovalScreen` (menunggu persetujuan), gagal → Toast error & status tetap rejected; `RegisterVendor` didaftarkan di pending-stack RootNavigator; `VendorOnboardingScreen` tidak lagi dipakai untuk alur rejected (tetap untuk edit profil approved). Backend: route `POST tenant/profile/resubmit` + `ProfileController@resubmit()` hanya untuk status rejected, hanya mengganti dokumen yang diunggah ulang (data profil lama dipertahankan), status → pending, `rejection_reason` di-null-kan, file lama dihapus setelah update; `ResubmitRequest` validasi minimal 1 dokumen; tenant pending/approved ditolak (422). Test baru `tests/Feature/Tenant/TenantResubmitTest.php` (5 skenario pass/fail). `php artisan test` → 65 tests OK; `npm run typecheck` → 0 error. Dokumentasi `issue-tenant-rejection-flow.md` diperbarui. | Selesai | #59 |
| 2026-10-22 | Mobile (Map Picker Register Tenant) | Implementasi issue #56: ganti peta native `react-native-maps` yang tampil kosong/tidak bisa digeser di Expo Go dengan **Leaflet + OpenStreetMap di dalam `react-native-webview`**: install `react-native-webview@13.16.1` via `npx expo install` + uninstall `react-native-maps` (bersih dari `package.json`, lockfile, node_modules, dan seluruh import di `src/`); `MapPickerModal.tsx` ditulis ulang — HTML Leaflet (pin SVG di tengah, tile `tile.openstreetmap.org`, `postMessage` untuk event `ready`/`center`/`tileError`, `baseUrl` agar tile membawa Referer), overlay spinner saat memuat, setelah 10 detik tanpa internet muncul pesan "Peta belum termuat...", tombol "Konfirmasi Lokasi" & "Gunakan Lokasi Saya" nonaktif sampai peta siap; titik lokasi dijadikan **wajib**: `RegisterVendorScreen.tsx` tambah state `locationError`, validasi `!coordinate` sebelum `registerVendor` (Toast "Titik lokasi belum dipilih" + baris berwarna merah `mapPickerRowError`/`mapPickerSubError`, request TIDAK dikirim), kirim `latitude: coordinate.latitude`/`longitude` tanpa spread kondisi, teks "Opsional — ..." diganti "Wajib dipilih — tandai lokasi usaha Anda di peta"; `useRegister.ts` ubah `latitude`/`longitude` jadi required (hapus `?`) dan append FormData tanpa kondisi. Backend TIDAK diubah (`nullable|required_with` dipertahankan agar registrasi tenant web yang belum kirim koordinat tetap diterima). `npm run typecheck` → 0 error. | Selesai | #56 |
| 2026-10-22 | Mobile & Backend (Map Picker Register Tenant) | Implementasi issue #55: Mobile — install `react-native-maps` via `npx expo install`; `app.json` daftarkan plugin `expo-location` dengan permission message; file baru `src/features/auth/components/MapPickerModal.tsx` (modal peta pin tetap tengah, posisi awal Yogyakarta `-7.7956, 110.3695`, tombol "Gunakan Lokasi Saya" memakai `expo-location` dengan pesan teks di dalam modal bila izin ditolak/GPS mati, koordinat 6 desimal); `RegisterVendorScreen.tsx` tambah satu baris "Pilih titik lokasi di peta" tepat di bawah field Alamat Lengkap (opsional, tombol X hapus titik, style meniru FileUploadField), modal dirender sebagai anak terakhir `KeyboardAvoidingView`, koordinat dikirim via spread di `handleRegister`; `useRegister.ts` tambah `latitude?`/`longitude?` di `RegisterVendorPayload` dan di-append ke FormData setelah `address`. Backend — `RegisterTenantRequest` tambah rules `nullable|required_with|numeric|between` untuk latitude/longitude; `Tenant/AuthController@register` simpan `latitude`/`longitude` di `TenantProfile::create` (kolom sudah nullable di migration); `Customer/TenantController@map` tambah `whereNotNull('latitude')->whereNotNull('longitude')` supaya tenant tanpa titik tidak muncul sebagai koordinat 0,0. `npm run typecheck` → 0 error. | Selesai | #55 |
| 2026-10-13 | Mobile & Backend (Foto Layanan) | Implementasi issue #53: URL foto mobile selalu dibangun dari path storage dengan host `API_BASE_URL`, termasuk endpoint detail/profil, sehingga tidak mempercayai host `full_url` dari `APP_URL`; alamat API mobile kini memakai `EXPO_PUBLIC_API_URL` lokal (fallback emulator Android), ditambahkan `.env.example` dan aturan ignore `.env*.local`; backend `ServiceResource.full_url` mengikuti host request via `asset()`, dengan panduan APP_URL LAN dan server `--host=0.0.0.0`/`storage:link`. Validasi silang di dua HP belum dilakukan karena tidak ada device/backend aktif. | Selesai | #53 |
| 2026-10-07 | Web (Frontend) | Implementasi issue #49: sesi admin disimpan di `sessionStorage` agar berakhir saat tab/browser ditutup, sementara sesi customer/tenant tetap memakai `localStorage`. `getSession()` menghapus sesi admin lama dari `localStorage` agar admin wajib login ulang setelah deploy; `clearSession()` membersihkan kedua storage. | Selesai | #49 |
| 2026-10-07 | Web (Frontend) | Implementasi issue #48: (1) fix bug approve/reject tenant — request web admin kini mengirim UUID (`/admin/tenants/{uuid}/approve` & `/reject`) sesuai route key `TenantProfile` (sebelumnya memakai `tenant.id` angka → 404); (2) halaman Sengketa dengan data dummy: tipe `Dispute`/`DisputeMessage`/`DisputeStatus`, mock data `features/admin/mocks/disputeMocks.ts`, daftar sengketa `/admin/disputes` (badge status warna kuning `open` / hijau `resolved`) dan ruang chat `/admin/disputes/[uuid]` (bubble chat kiri/kanan, kirim pesan sebagai Admin, tombol "Tandai Selesai"), catatan "Data contoh — belum terhubung ke backend." di UI, nav "Transaksi" diganti "Sengketa" di sidebar, folder `app/admin/bookings/` dihapus. TODO komentar disisipkan pada titik yang nanti disambungkan ke API asli. `bun run lint` → 0 error; backend tidak diubah. | Selesai | #48 |
| 2026-10-02 | Web & Backend (Admin) | Fix "approve/reject tenant pending di web admin tidak berfungsi": root cause = `TenantProfile::getRouteKeyName()` memakai `uuid` sebagai identitas publik tenant (konsisten dengan API publik `/tenants/{uuid}` & `Booking`), sedangkan frontend web admin mengirim **id numerik** ke route admin yang berbasis uuid → Laravel tidak menemukan profil dan mengembalikan 404. Solusi mengikuti konvensi desain uuid: frontend web admin (`types.ts`, `adminApi.ts`, `admin/vendors/page.tsx`) dan mobile `adminApi.ts` diubah agar mengirim **uuid** (`/admin/tenants/{uuid}/approve` & `/reject`); binding route backend tetap default berbasis uuid (tidak diubah). Tambah regression test `tests/Feature/Admin/TenantApprovalTest.php` (list pending, approve by uuid → approved, reject by uuid + alasan → rejected & rejection_reason tersimpan, non-admin → 403). | Selesai | - |
| 2026-10-02 | Web (Frontend) | Implementasi issue #47: sesi auth tidak lagi dibaca saat render awal; `useAuth` memuat sesi dari `localStorage` setelah hydration, dan layout admin menampilkan status Memuat... sebelum memvalidasi role serta mengarahkan non-admin ke `/admin-login`. | Selesai | #47 |
| 2026-09-30 | Web & Backend (Admin) | Implementasi issue #44: halaman login admin tersembunyi di `/admin-login`, guard role pada layout admin, total customer dan tenant pada summary API serta enam kartu dashboard. Tes feature memverifikasi total via route admin. | Selesai | #44 |
| 2026-09-29 | Web (Frontend) | Implementasi issue #42: dashboard admin terhubung ke API asli. Struktur layout dirapikan — Navbar/Footer publik dipindah ke route group `(site)` (URL `/`, `/login`, `/register`, `/dashboard` tetap), `/admin/*` kini memakai sidebar admin sendiri tanpa Navbar/Footer publik. `lib/api.ts` otomatis mengirim header `Authorization: Bearer` + dukungan method `PATCH`. Halaman admin dibuat ulang dengan data asli backend: dashboard (summary + polling 30 dtk), verifikasi vendor (tenant pending asli + Setujui/Tolak dengan alasan wajib dan tombol disabled), monitoring transaksi (tabel booking + filter status yang benar-benar mengirim ke backend + polling 20 dtk), dan Users ditandai "Segera Hadir". File baru: `features/admin/services/adminApi.ts`, `features/admin/components/AdminSidebar.tsx`, `app/admin/layout.tsx` (ikon SVG inline, tanpa dependency baru). `bun run lint` → 0 error; backend tidak diubah. | Selesai | #42 |
| 2026-09-27 | Web (Frontend) | Implementasi issue #40: landing page dilengkapi widget tab kategori interaktif, value props dan promo/features dengan foto wisuda Unsplash terverifikasi; CTA utama dibuat bulat, kartu layanan diberi radius/shadow sesuai spec, klaim statistik tak bersumber diganti fakta produk, dan footer mendapat kolom kategori populer. Tanpa dependency baru. | Selesai | #40 |
| 2026-09-27 | Web (Frontend) | Implementasi issue #39: landing page diberi animasi scroll-reveal (komponen baru `RevealOnScroll` berbasis IntersectionObserver, tanpa dependency baru), background dekoratif (blob blur + pola titik) di seksi hero, angka statistik, kategori, untuk-tenant, dan CTA, seksi baru "Layanan Pilihan" yang menampilkan data asli `GET /services` (diambil server-side saat render, otomatis disembunyikan kalau backend tidak jalan/tidak ada data), dan perbaikan tipe `types/service.ts` agar sesuai `ServiceResource`. `bun run lint` → 0 error; backend tidak diubah. | Selesai | #39 |
| 2026-09-27 | Web (Frontend) | Implementasi issue #38: perbaikan default API base URL ke `/api/v1`, dokumentasi `.env.example`, pengecualian file environment contoh dari ignore, dan penyelarasan label/placeholder register tenant menjadi Nama Bisnis / Toko. `bun run lint` dan `bun run build` berhasil; backend tidak diubah. | Selesai | #38 |
| 2026-09-27 | Web (Frontend) | Implementasi issue #36: integrasi API login dan register Customer/Tenant, session auth global dengan status tenant, persistensi user/token, validasi register, pilihan kategori tenant, redirect approval, serta redesign halaman register mengikuti brand JogjaHub. `bun run lint` dan `bun run build` berhasil; backend tidak diubah. | Selesai | #36 |
| 2026-09-27 | Web (Frontend) | Implementasi issue #34: landing page JogjaHub berbahasa Indonesia dengan banner ilustratif, kategori, social proof, cara kerja, CTA tenant, footer, tema Lexend/Inter, serta login Customer/Tenant dengan validasi, `POST {API_BASE_URL}/auth/login`, penyimpanan token, dan redirect sesuai role. `bun run lint` dan `bun run build` berhasil; backend tidak diubah. | Selesai | #34 |
| 2026-09-26 | Customer (Mobile) | Commit `aa55d1dd`: implementasi halaman profil customer dengan nama/email user dan konfirmasi logout melalui `useLogout`; bottom bar Customer dibuat responsif terhadap safe-area inset agar padding dan tinggi menyesuaikan berbagai perangkat; konflik merge pada `constants/config.ts` dibersihkan dan URL API lokal diperbarui. | Selesai | - |
| 2026-09-23 | Web (Frontend) | Implementasi issue #31: pembuatan struktur folder dasar `jogjahub-web` sesuai App Router Next.js, routing halaman autentikasi, dashboard, vendor, dan admin, komponen reusable UI dasar (`Button`, `Input`, `Card`, `Modal`), serta constant/type dasar untuk auth, vendor, booking, dan route. Build & lint verified: `bun run build` dan `bun run lint` berhasil. | Selesai | #31 |
| 2026-09-23 | Calendar (Mobile) | Fix issue #28: refresh daftar layanan dengan `useFocusEffect` saat kembali ke tab Kalender tanpa mereset layanan aktif yang masih valid; tambah shortcut double-tap tanggal untuk membuka AddSlotModal dengan tanggal terpilih, guard saat belum ada layanan, dan hint penggunaan. `npm run typecheck` -> 0 error. | Selesai | #28 |
| 2026-09-23 | Calendar (Mobile) | Implementasi redesign ManageCalendarScreen (issue #26): service picker, daftar slot per tanggal, tambah slot via AddSlotModal dengan validasi client-side, hapus slot via API termasuk pesan 422 booking, status kalender dari slot asli, header konsisten, dan bagian yang belum didukung backend diberi label Segera Hadir serta disabled. `npm run typecheck` -> 0 error. | Selesai | #26 |
| 2026-09-21 | Listing (Mobile) | Fix "Listing Layanan Tidak Muncul di ListingScreen, Dashboard, Profile, dan Kalender" (issue #24): Perbaikan root cause gagalnya parsing data `services`. Frontend salah menangkap response dari endpoint `/tenant/services`. Diubah polanya agar mendukung array mentah (`res.data.data` yang tidak memiliki property `.data`) maupun paginator (mendukung fallback). Diperbaiki di 4 file (`ListingScreen.tsx`, `MyServicesSection.tsx`, `VendorProfileScreen.tsx`, `ManageCalendarScreen.tsx`). `npm run typecheck` → 0 error. | Selesai | #24 |
| 2026-09-21 | Listing (Backend & Mobile) | Fix "listing baru tidak muncul di ListingScreen & Dashboard" (issue #22): `ServiceController@index()` tambah `->orderBy('created_at', 'desc')` (urutan deterministik, layanan terbaru selalu paling atas) dan ubah `->paginate(15)` → `->paginate(100)` (mobile app tidak pernah minta halaman berikutnya, jadi layanan ke-16+ sebelumnya tersembunyi di halaman 2 yang tak pernah di-fetch); `ListingScreen.tsx` & `MyServicesSection.tsx` tambah `Toast.show` error di blok `catch` `loadServices()` supaya kegagalan reload tidak diam-diam (user lihat list lama tanpa keterangan). Response shape tidak berubah (tidak ada breaking change). `npm run typecheck` → 0 error. | Selesai | #22 |
| 2026-09-21 | Auth (Mobile) | Persistensi sesi login dengan AsyncStorage (issue #21): `tokenStore.ts` simpan/hapus token ke `@jogjahub/token` (fire-and-forget) + tambah `loadPersistedToken()`; `authSlice.ts` tambah state `isHydrated` & reducer `restoreSession`; file baru `authListener.ts` (middleware listener → tulis/hapus `@jogjahub/session` saat `setSession`/`setTenantProfile`/`logout`); file baru `bootstrapAuth.ts` (thunk restore sesi saat app start, cleanup data korup); `RootNavigator.tsx` guard splash loading selama `isHydrated=false` + panggil `bootstrapAuth()`; `store/index.ts` pasang listener middleware. `useLogout.ts` tidak diubah (listener middleware sudah handle clear session saat logout). `npm run typecheck` → 0 error. | Selesai | #21 |
| 2026-09-20 | Auth (Mobile) | Fix bug kompilasi folder auth: commit "design page auth v1" (0fef9775) diduplica kode lama+nova di RoleSwitchTab (Pressable tanpa closing tag), AuthHeader (style key duplicat), LoginScreen & RegisterCustomerScreen (blok UI double, nesting JSX broken, brace hilang), dan shared components Button/Input/Card/FileUploadField yang dipakai screens auth. Di-rewrite bersih, pakai design nova. Frontend only (backend 0 ubah). `npm run typecheck` → 0 error. | Selesai | - |
| 2026-09-19 | Core Docs | Pembuatan `agent.md` sebagai basis konteks PRD, arsitektur, dan SOP 4 tahap pengerjaan. | Selesai | - |

### 5.1 Panduan Penjelasan Teknis (Untuk Presentasi / Tanya-Jawab Dosen)

Ringkasan poin-poin teknis yang bisa langsung digunakan saat menjelaskan perubahan terbaru kepada dosen:

1. **Mengapa sebelumnya fetch data terasa lambat, dan bagaimana cara mengatasinya?**
   - **Akar masalah di Backend & Database:** Ditemukan query `N+1` pada inbox chat (`ConversationResource` menembak 1 query `COUNT(*)` per percakapan), perhitungan rata-rata rating layanan yang menarik seluruh data booking/review ke RAM PHP, 8 query terpisah pada summary admin, `reconcile()` escrow berulang di tiap halaman paginasi, serta belum adanya indeks PostgreSQL pada kolom foreign key (`PostgreSQL` tidak otomatis membuat indeks FK seperti MySQL).
   - **Akar masalah di Frontend & Lingkungan Lokal:** Tidak ada deduplikasi request/cache saat pindah halaman, beberapa komponen melakukan polling & fetch ganda (mis. layout + halaman dashboard tenant), paginasi statistik menarik 15 data secara berurutan, dan URL `http://localhost:8000` di Windows memicu jeda fallback IPv6 `::1` ke `127.0.0.1` di atas `php artisan serve` yang single-threaded.
   - **Solusi terukur:** Menambahkan 11 indeks PostgreSQL lewat migrasi, mengganti N+1 menjadi `withCount`, memindahkan agregasi ke SQL, menambah `per_page=100` + paralelisasi di web & mobile, membangun layer deduplikasi + cache SWR di `src/lib/api.ts`, serta beralih ke `127.0.0.1`. Seluruh **105 test PHPUnit (552 assertions)** tetap lulus 100%.

2. **Mengapa sempat muncul error `categories.find is not a function` setelah caching ditambahkan?**
   - Di **Laravel 12**, opsi keamanan `cache.serializable_classes` bernilai `false` secara bawaan untuk mencegah *PHP Object Injection*. Ketika `Eloquent\Collection` disimpan langsung ke cache, hasil `unserialize()` menjadi `__PHP_Incomplete_Class` (bukan array JSON).
   - **Solusi:** Menyimpan hasil query sebagai array PHP murni (`->toArray()`) sebelum masuk `Cache::remember`, membersihkan cache lama, dan menambah guard `Array.isArray(...)` di komponen React (`ServiceDiscovery` dan `CustomerShopHome`).

3. **Bagaimana statistik tenant di Web disamakan dengan aplikasi Mobile?**
   - Logika perhitungan periode WIB (`UTC+7`, 4 rentang: `Hari Ini`, `Minggu`, `Bulan`, `Tahun`) beserta 3 metrik utama (`Total Pendapatan` dari `paid_at`, `Total Pesanan` dari `created_at`, dan `Rata-rata per Pembayaran`) diporting langsung dari `jogjahub-mobile/src/features/vendor/statistics/bookingStats.ts` ke `jogjahub-web/src/features/vendor/bookingStats.ts`.
   - Visualisasi memakai SVG kustom tanpa library chart berat (`TenantStatChart.tsx`) yang mendukung mode **Area** (kurva Bezier) dan **Batang**, inspeksi data lewat hover/keyboard, serta tombol sembunyikan saldo global.

4. **Bagaimana cara kerja fitur Chat dua arah antara Customer dan Tenant di Web?**
   - Memanfaatkan endpoint API Laravel Sanctum yang sama dengan aplikasi mobile (`/api/v1/customer/conversations` dan `/api/v1/tenant/conversations`), sehingga pesan yang dikirim dari Web langsung sinkron dengan Mobile secara dua arah.
   - Satu komponen reusable (`ChatWorkspace.tsx`) dipakai oleh kedua role, mendukung mulai chat baru langsung dari kartu usaha / halaman detail layanan (`/dashboard/chat?tenant=<uuid>`), polling otomatis hanya ketika tab browser sedang aktif (`document.visibilityState === "visible"`), penandaan pesan terbaca (`PATCH .../read`), dan badge jumlah pesan belum dibaca di sidebar customer maupun tenant.

5. **Bagaimana konsistensi UX & animasi dijaga tanpa memberatkan performa?**
   - Seluruh animasi web (`WeightWave`, `ParallaxScroll`/`ParallaxMedia`, `GetStartedButton`, `CapybaraLoader`) dibangun ringan tanpa menambah dependency npm baru, berhenti otomatis saat di luar viewport (`IntersectionObserver`) atau saat scroll diam, memenuhi rasio kontras **WCAG AA**, serta menghormati preferensi aksesibilitas `prefers-reduced-motion`.

---

## 6. Antrean Tugas & Prioritas Selanjutnya (Backlog Prioritas)

1. **[Customer] Routing & CatalogScreen**:
   - Daftarkan layar `Catalog` dan `VendorDetail` di `CustomerStackNavigator.tsx`.
   - Bangun UI `CatalogScreen.tsx` untuk menampilkan daftar vendor dan layanan berdasarkan kategori/sub-kategori wisuda dengan filter.
2. **[Customer] VendorDetailScreen**:
   - Tampilkan informasi profil vendor, paket layanan wisuda, dan alamat/lokasi. Arahkan pemilihan layanan ke checkout di JogjaHub.
3. **[Customer] MyBookingsScreen & BookingDetailScreen**:
   - Hubungkan ke `bookingApi.listMyBookings()` dan `bookingApi.cancelBooking()`.
4. **[Copywriting & Cleanup] Penyelarasan Istilah**:
   - Ubah terminologi di `HomeScreen.tsx` ("Renter Dashboard" & "Wisatamu") menjadi konteks resmi JogjaHub Wisuda.
   - Bersihkan peringatan `baseUrl` di `tsconfig.json`.
