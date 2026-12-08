# JogjaHub Web · Desain beranda

Beranda publik `/` membantu wisudawan dan keluarga menemukan usaha lokal di Yogyakarta, membandingkan layanan, dan membuka detail pemesanan. Pemilik usaha bisa mendaftar dari bagian tenant.

## Arah visual

Katalog editorial dengan judul besar, fotografi berwarna, dan garis tipis yang menata isi. **ENERGY 3 / RHYTHM 3 / MOTION 3.** Hero asimetris mengalir ke pita kategori, baris katalog, ajakan tenant berlatar navy, panduan, dan footer. Garis registrasi hanya muncul di hero pada layar lebar untuk mengikat judul dengan bingkai foto.

| Peran | Nilai | Penerapan |
| --- | --- | --- |
| Kanvas | `#FFF8F2` | Header, hero, katalog, panduan |
| Panel dan aksen | `#FFFCF8` / `#FFF0E5` | Permukaan kontrol dan bingkai foto, pita kategori, hasil kosong, filter aktif |
| Teks dan isi CTA | `var(--jh-text)` · `#121C2A` | Judul, isi tombol oranye, outline judul |
| Teks sekunder | `var(--jh-muted)` · `#5A4136` | Deskripsi, metadata, caption |
| Aksi | `var(--jh-cta)` · `#FF6B00` | CTA utama, daftar customer, fokus di permukaan gelap |
| Aksen teks | `var(--jh-primary)` · `#A04100` | Judul miring, label kategori, fokus di permukaan terang |
| Garis dan batas kontrol | `#E2BFB0` / `#8E7164` | Divider dan batas input atau tombol sekunder |
| Navy | `var(--jh-navy)` / `var(--jh-navy-deep)` | Bagian tenant dan footer. Gunakan teks krem |

Lexend memberi bentuk kuat pada judul dan wordmark. Inter dipakai untuk navigasi, isi, dan kontrol. Playfair Display Italic memberi kontras pada frasa *di Jogja.* dan kategori tengah. Monospace dipakai untuk caption foto, subkategori, dan nomor panduan agar mudah dibedakan dari isi. Sudut persegi menyatukan foto dan panel katalog. Bentuk bulat membedakan CTA header dan penanda detail desktop.

Lebar konten maksimum `1600 px`. Margin kiri dan kanan `40 px` pada desktop, `24 px` pada tablet, dan `16 px` pada ponsel. Biarkan nama layanan, kategori, dan teks kontrol panjang membungkus.

## Susunan beranda

### Header

Tinggi minimum `80 px` pada desktop, `72 px` pada tablet, dan `64 px` pada ponsel. Susun navigasi bagian di kiri, wordmark di tengah, serta **Masuk** dan **Daftar** di kanan. Di bawah `1024 px`, tampilkan wordmark dan tombol **Menu** berlabel. Escape menutup menu dan mengembalikan fokus. Pilihan tautan bagian menutup menu dan memindahkan fokus ke judul tujuan.

### Hero dan pita kategori

Sejajarkan judul **Persiapan wisuda di Jogja.** dengan foto studio. Judul memakai Lexend solid, Lexend outline, lalu Playfair oranye tua. Teks solid berlaku pada ponsel dan forced colors. Ukuran judul mengikuti viewport dari sekitar `44 px` pada ponsel kecil hingga sekitar `140 px` pada desktop lebar. **Cari layanan** mengarah ke `#layanan`, dengan panah bawah yang mengikuti arah perpindahan.

Pakai [foto toga dan buket](public/images/fallback-dokumentasi.jpg), bingkai peach, dan caption **Ilustrasi persiapan wisuda**. Pertahankan warna aset agar detail buket terlihat. Foto dimuat lebih awal dengan prioritas tinggi. Pada ponsel, foto mengikuti teks dengan crop `4:3`. Pita di bawah hero menampilkan **Rias & busana**, **Penginapan**, dan **Hadiah wisuda** dalam tiga kolom statis yang dapat membungkus.

### Katalog · `#layanan`

Tempatkan judul **Temukan layanan wisuda** di atas panel kontrol. Desktop menempatkan pencarian di kiri dan kategori di kanan. Ponsel memakai kolom pencarian di atas disclosure **Filter kategori**. Label pencarian selalu terlihat. Tombol kategori memakai `aria-pressed`. **Reset filter** tersedia saat ada kata kunci atau kategori terpilih.

Setiap hasil adalah satu tautan ke `/services/{id}`. Teks memuat nama layanan, usaha, informasi yang tersedia, dan harga Rupiah dengan satuan **per malam** atau **per sesi** jika berlaku. Tampilkan rating hanya ketika data tersedia. Foto layanan memakai foto utama, lalu foto yang tersedia jika foto utama gagal. Desktop memakai gambar di kanan dengan aksi **Lihat detail** berbentuk lingkaran. Saat foto tidak tersedia, desktop memakai bidang peach yang lebih pendek dengan label subkategori. Ponsel menampilkan foto yang tersedia di atas isi dan menempatkan label aksi di bawah.

| Kondisi | Tampilan |
| --- | --- |
| Memuat | Umumkan pemuatan. Cadangkan ruang di bawah kontrol dan pertahankan hasil sebelumnya saat memuat kueri baru |
| Filter kosong | Tampilkan **Layanan tidak ditemukan** dengan saran mengubah kata kunci atau kategori |
| Katalog kosong | Tampilkan **Belum ada layanan yang ditampilkan** |
| Kategori gagal | Tampilkan **Coba lagi** dan biarkan pencarian tersedia |
| Hasil gagal | Tampilkan **Layanan belum dapat dimuat** dan **Coba lagi** |
| Paginasi | Tampilkan posisi halaman dan nonaktifkan tombol di batas halaman |

### Tenant, panduan, dan footer

Bagian `#untuk-tenant` memakai [foto buket dan hadiah](public/images/fallback-gifting.jpg) di kiri dan bidang navy dengan judul **Tampilkan usahamu di JogjaHub** di kanan. Ponsel menempatkan ajakan dan **Daftar sebagai tenant** sebelum foto.

Bagian `#cara-kerja` memakai urutan langkah yang dipisahkan garis. Jelaskan pemeriksaan detail, login customer, serta perbedaan slot layanan dan tanggal penginapan. Cantumkan pemberitahuan pembayaran demo serta tautan **Kembali ke katalog**.

Footer memakai navy dalam. Tampilkan tautan menuju katalog, panduan, pendaftaran customer, dan pendaftaran tenant. Wordmark besar di pita bawah bersifat dekoratif dan tersembunyi dari pembaca layar.

## Interaksi dan verifikasi

- Navigasi memakai tautan asli dan perubahan state memakai tombol asli. Gunakan fokus `2 px` dengan offset `4 px`, target sentuh minimal `44 px`, dan skip link menuju konten utama.
- Gerak dibatasi ke respons aksi dan pembesaran halus foto katalog dengan mouse atau keyboard. Semua informasi terlihat sebelum interaksi. Hormati `prefers-reduced-motion`.
- Periksa lebar `320`, `390`, `768`, `1024`, `1280`, dan `1600 px`, termasuk teks panjang dan zoom `200%`. Periksa menu dengan keyboard, tautan bagian, pencarian, pilihan filter, reset, retry, dan batas paginasi.
- Pakai satu `main` dan satu `h1`. Cadangkan ruang untuk foto dan pertahankan kontras teks saat hover, fokus, dan aktif.

## Pemetaan implementasi

| Area | Sumber |
| --- | --- |
| Beranda dan gaya | [page.tsx](src/app/page.tsx), [landing.css](src/app/landing.css) |
| Navigasi beranda | [LandingHeader.tsx](src/components/landing/LandingHeader.tsx), [routes.ts](src/constants/routes.ts) |
| Katalog | [ServiceDiscovery.tsx](src/components/landing/ServiceDiscovery.tsx) memakai `GET /categories` dan `GET /services` dengan `page`, `q`, dan `category_id`. Dashboard customer memakai tampilan katalog customer |
| Detail dan booking | [Halaman detail](<src/app/(site)/services/[id]/page.tsx>), [ServiceBookingPanel.tsx](src/components/customer/ServiceBookingPanel.tsx) |
| Token merek | [globals.css](src/app/globals.css), [layout.tsx](src/app/layout.tsx) |
