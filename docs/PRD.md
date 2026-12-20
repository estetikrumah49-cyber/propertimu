# PRD — Website Agensi Properti

> **Dokumen ini adalah sumber kebenaran (single source of truth) untuk Claude Code.**
> Simpan sebagai `docs/PRD.md` di root proyek. Baca seluruh bagian 0 sebelum menulis kode apa pun.

| | |
|---|---|
| **Nama proyek** | **Darsatara** — Website Agensi Properti |
| **Versi dokumen** | 1.0 |
| **Bahasa antarmuka** | Indonesia (kode, nama variabel, dan komentar kode: Inggris) |
| **Model bisnis** | Agensi/perantara: pemilik menitipkan properti, **tim admin yang memasang listing** |

---

## 0. Aturan Kerja untuk Claude Code (WAJIB DIBACA)

### 0.1 Cara bekerja

1. **Kerjakan berurutan per milestone** (bagian 13). Jangan loncat ke milestone berikutnya sebelum *Definition of Done* milestone saat ini terpenuhi.
2. **Satu sesi = satu task kecil** (kode `M2.3`, dan seterusnya). Jangan mengerjakan satu milestone penuh sekaligus. Pemilik proyek memakai paket langganan dengan batas pemakaian, jadi pekerjaan harus dipecah kecil dan selalu berakhir di kondisi yang stabil.
3. **Mulai dengan rencana**: sebelum menulis kode, tulis rencana singkat (file yang akan dibuat/diubah, 5–10 baris), lalu tunggu persetujuan jika ada keputusan yang belum jelas.
4. **Akhiri setiap task dengan**:
   - `npm run lint` dan `npm run build` lolos tanpa error,
   - commit git dengan pesan jelas (`feat: ...`, `fix: ...`, `chore: ...`),
   - centang task yang selesai di **bagian 15 (Progress Tracker)**,
   - ringkasan 3–5 baris: apa yang selesai, apa yang belum, dan langkah berikutnya.
5. **Jangan menambah fitur di luar scope** (bagian 2). Jika menemukan ide bagus, catat di bagian 17 (Backlog), jangan langsung dibangun.
6. **Jika ada hal ambigu atau data yang belum ada** (lihat bagian 16, Pertanyaan Terbuka), **tanyakan ke pemilik proyek**. Jangan mengarang nomor WhatsApp, nama brand, harga, atau data bisnis. Gunakan placeholder yang jelas, misalnya `6281234567890`, dan simpan di konfigurasi, bukan di-hardcode.

### 0.2 Aturan teknis yang tidak boleh dilanggar

- **TypeScript `strict: true`**. Tidak boleh memakai `any` tanpa alasan tertulis.
- **Data internal pemilik tidak boleh bocor ke publik** (nama pemilik, kontak pemilik, harga minimal, komisi, dokumen). Lihat bagian 9.2.
- **Semua input divalidasi di server** dengan Zod, termasuk input dari form admin.
- **Jangan commit rahasia** (API key, password, `.env`). Sediakan `.env.example`.
- **Jangan mengganti tech stack** (bagian 8) tanpa persetujuan pemilik.
- **Jangan menambah dependensi berat** tanpa alasan. Sebutkan alasannya di pesan commit.
- **Mobile-first**: rancang dan uji untuk layar 360 px dahulu, baru desktop.
- **Gambar seed/dummy** harus memakai placeholder yang bebas hak cipta. Jangan mengunduh foto dari internet.
- **Teks antarmuka bahasa Indonesia** yang natural, bukan terjemahan kaku.

### 0.3 Tips hemat pemakaian (paket Pro)

- Mulai sesi baru (`/clear`) setiap berpindah milestone agar konteks tidak membengkak.
- Rujuk bagian PRD dengan nomor ("kerjakan M2.3 sesuai PRD bagian 5.2") daripada menempel ulang isi dokumen.
- Jaga `CLAUDE.md` tetap pendek. Detail ada di PRD ini.
- Gunakan plan mode untuk task yang menyentuh banyak file, lalu eksekusi setelah rencana disetujui.
- Commit sering supaya pekerjaan aman jika sesi terhenti karena batas pemakaian.

---

## 1. Ringkasan Produk

### 1.1 Visi
Website tempat orang mencari **rumah, kavling, apartemen, villa, kontrakan, kos, dan cluster** untuk dibeli atau disewa, dengan listing yang **sudah dicek tim kami**, sehingga pengunjung percaya dan langsung menghubungi via WhatsApp.

### 1.2 Model bisnis
- Pemilik menitipkan properti ke agensi (lewat form atau kontak langsung).
- Tim agensi survei, foto, mengumpulkan data dan dokumen, lalu **admin mengunggah listing**.
- Calon pembeli/penyewa menghubungi lewat WhatsApp atau form. Tim agensi menindaklanjuti, bernegosiasi, dan menutup transaksi.
- Pendapatan: **komisi** dari transaksi jual atau sewa.
- **Pemilik tidak punya akun** di website. Bukan marketplace terbuka (lihat bagian 2.2).

### 1.3 Pengguna
| Peran | Tujuan |
|---|---|
| **Pencari properti** (publik) | Menemukan properti sesuai kebutuhan dan budget, lalu menghubungi agen dengan cepat |
| **Pemilik properti** (publik, tanpa akun) | Menitipkan propertinya ke agensi dengan mudah |
| **Staff** (login) | Mengelola listing dan menindaklanjuti calon pembeli/penyewa |
| **Admin** (login) | Semua hal staff, ditambah kelola pengguna, komisi, dan pengaturan situs |

### 1.4 Tujuan dan metrik sukses (3 bulan pertama setelah rilis)
- Admin dapat membuat satu listing lengkap (dengan 8 foto) dalam **≤ 10 menit**.
- Halaman publik memenuhi **Lighthouse mobile ≥ 85** (Performance) dan **≥ 90** (SEO, Accessibility).
- Setiap listing terindeks Google (sitemap terkirim ke Search Console).
- Seluruh pesan masuk (form + klik WhatsApp) tercatat dan terlihat di panel admin.

---

## 2. Ruang Lingkup

### 2.1 Masuk scope (MVP, Fase 1)
- Situs publik: beranda, pencarian + filter, detail properti, form titip properti, form hubungi, halaman statis.
- Tombol WhatsApp di setiap listing dengan pesan otomatis.
- Panel admin: manajemen listing, data pemilik (internal), leads, titipan properti, komisi dasar, pengaturan situs, manajemen staff.
- SEO dasar (sitemap, metadata, structured data).
- Arsitektur yang mendukung **ketujuh jenis properti**, dengan hanya jenis terpilih yang aktif saat peluncuran (lihat bagian 4).

### 2.2 Di luar scope (JANGAN dibangun di Fase 1)
- Registrasi/akun pemilik atau agen eksternal, serta marketplace terbuka.
- Pembayaran online, booking online, dan kalender ketersediaan villa.
- Chat internal, review/rating, dan notifikasi WhatsApp otomatis.
- Simulasi KPR, kalkulator pajak, favorit/bandingkan, dan akun pengunjung.
- Multi-bahasa, aplikasi mobile native, dan virtual tour 360°.

Daftar ini dipetakan ke Fase 2 dan 3 di bagian 17.

---

## 3. User Stories (ringkas)

**Pencari properti**
- Sebagai pencari, saya ingin memfilter berdasarkan jenis, lokasi, dan harga agar cepat menemukan yang cocok.
- Saya ingin melihat foto, lokasi di peta, dan spesifikasi lengkap sebelum menghubungi.
- Saya ingin menekan satu tombol untuk chat WhatsApp dengan pesan yang sudah terisi nama properti.
- Saya ingin tahu apakah properti sudah diverifikasi dan apakah masih tersedia.

**Pemilik properti**
- Sebagai pemilik, saya ingin mengisi form singkat untuk menitipkan properti tanpa harus membuat akun.

**Staff/Admin**
- Saya ingin menambah listing dengan form yang menyesuaikan jenis properti.
- Saya ingin menyimpan data pemilik dan dokumen secara aman, terpisah dari data publik.
- Saya ingin melihat siapa yang menghubungi, tertarik ke properti apa, dan sudah di-follow up atau belum.
- Saya ingin mengubah status listing (tersedia, negosiasi, terjual/tersewa) dan mencatat komisi saat deal.

---

## 4. Jenis Properti

Sistem mendukung 7 jenis. Aktif tidaknya tiap jenis diatur lewat konfigurasi, bukan perubahan kode.

| Kode | Nama tampilan | Mode umum | Aktif saat peluncuran |
|---|---|---|---|
| `rumah` | Rumah | jual, sewa | **Default aktif** (konfirmasi pemilik) |
| `kavling` | Kavling / Tanah | jual | **Default aktif** |
| `kontrakan` | Kontrakan | sewa | **Default aktif** |
| `kos` | Kos | sewa | **Default aktif** |
| `apartemen` | Apartemen | jual, sewa | Nonaktif |
| `villa` | Villa | jual, sewa (harian) | Nonaktif |
| `cluster` | Cluster / Perumahan | jual | Nonaktif |

**Persyaratan implementasi:**
- Buat **registry jenis properti** di `src/lib/property-types/` (satu file per jenis) berisi: kode, label, mode yang diizinkan, skema Zod untuk `attributes`, definisi field form admin, dan definisi filter khusus jenis.
- Konfigurasi `ENABLED_PROPERTY_TYPES` (env atau `site_settings`) menentukan jenis yang muncul di admin dan publik.
- Menambah jenis baru = menambah satu file registry + mengaktifkannya. **Tidak boleh** ada percabangan `if (type === 'kos')` yang tersebar di banyak tempat.

### 4.1 Atribut khusus per jenis (disimpan di `properties.attributes` JSONB)

| Jenis | Atribut |
|---|---|
| **rumah** | `carports`, `electricity_watt`, `water_source` (pdam/sumur/keduanya), `orientation`, `furnished` (tidak/semi/full), `condition` (baru/bekas/renovasi), `year_built`, `kpr_available` |
| **kavling** | `land_shape`, `road_width_m`, `frontage_m`, `soil_status` (matang/belum), `contour`, `zoning`, `has_siteplan`, *(harga per m² dihitung otomatis dari harga dan luas)* |
| **kontrakan** | `deposit`, `min_rental_months`, `occupant_rule` (keluarga/karyawan/bebas), `pets_allowed`, `electricity_watt`, `water_source`, `payment_term` (bulanan/tahunan) |
| **kos** | `gender` (putra/putri/campur), `bathroom` (dalam/luar), `ac`, `wifi`, `electricity_included`, `water_included`, `curfew` (teks, boleh kosong), `total_rooms`, `available_rooms`, `room_size_m2`, `deposit`, `parking`, `min_stay_months` |
| **apartemen** | `tower`, `floor`, `unit_type` (studio/1BR/2BR/3BR), `furnished`, `service_charge_monthly`, `view`, `building_facilities` |
| **villa** | `guest_capacity`, `has_pool`, `min_stay_nights`, `peak_season_price`, `checkin_time`, `checkout_time`, `house_rules` |
| **cluster** | `developer_name`, `total_units`, `available_units`, `construction_status` (ready/inden/progres), `handover_date`, `promo`, `brochure_url`, `unit_types` (array: nama, luas tanah, luas bangunan, harga), `one_gate`, `security_24h` |

---

## 5. Kebutuhan Fungsional

Format: `FR-xx` + kriteria penerimaan (*acceptance criteria*, AC).

### 5.1 Situs publik

**FR-01 Beranda `/`**
- Hero dengan kotak pencarian cepat (mode jual/sewa, jenis, kota, tombol Cari).
- Seksi: kategori jenis properti (hanya jenis aktif), listing unggulan (`is_featured`), listing terbaru, keunggulan agensi ("Listing terverifikasi", dll.), ajakan "Titip Properti Anda", dan tombol WhatsApp mengambang.
- AC: LCP < 2,5 detik pada simulasi mobile; semua gambar memakai `next/image`.

**FR-02 Pencarian & daftar listing**
- Rute: `/dijual`, `/disewa`, `/dijual/[jenis]`, `/dijual/[jenis]/[kota]`, dan padanannya untuk `/disewa` (lihat bagian 10).
- Filter: jenis, kota/kecamatan, rentang harga, luas tanah, luas bangunan, kamar tidur (minimal), kamar mandi (minimal), sertifikat, furnished, kata kunci, **ditambah filter khusus jenis dari registry** (contoh: kos → gender, kamar mandi dalam, AC), dan periode harga untuk sewa.
- Urutan: terbaru, harga terendah, harga tertinggi, luas terbesar.
- Hasil dirender **di server** (SSR) agar bisa diindeks. Filter tersinkron dengan **query string URL** agar bisa dibagikan.
- Paginasi 12 listing per halaman.
- Hanya listing berstatus `published` dan `negotiating` yang tampil. Properti `sold`/`rented` **tidak masuk daftar**, tetapi URL detailnya tetap hidup dengan banner "Sudah terjual/tersewa" (baik untuk SEO).
- Tampilan kartu: foto sampul, badge (Terverifikasi, Unggulan, Negosiasi), harga terformat, judul, lokasi (kecamatan, kota), ringkasan spesifikasi sesuai jenis.
- AC: keadaan kosong ("Belum ada properti yang cocok") ditampilkan dengan saran melonggarkan filter; ada skeleton loading.

**FR-03 Detail properti**
- Galeri foto (geser di mobile, lightbox), harga, badge status, spesifikasi umum dan khusus jenis, deskripsi, daftar fasilitas, sertifikat, peta lokasi, listing terkait (jenis + kota sama), serta tombol berbagi (salin tautan, WhatsApp).
- **CTA lengket (sticky) di bawah layar mobile**: tombol WhatsApp dan Telepon.
- Form "Tanya Properti Ini" (nama, nomor WhatsApp, pesan, persetujuan data pribadi).
- Peta: Leaflet + OpenStreetMap. Jika `show_exact_location = false`, tampilkan **lingkaran area ±500 m**, bukan pin tepat.
- Properti `sold`/`rented`: tampilkan banner, sembunyikan form, tampilkan CTA "Lihat properti serupa".
- AC: nomor pemilik **tidak pernah** muncul; semua kontak mengarah ke nomor agensi/staff.

**FR-04 WhatsApp CTA**
- Tautan `https://wa.me/{nomor}?text={pesan}` dengan pesan: `Halo, saya tertarik dengan properti "{judul}" ({URL halaman}). Apakah masih tersedia?`
- Nomor diambil dari staff yang ditugaskan (`assigned_to`); jika kosong, pakai nomor utama di `site_settings`.
- Normalisasi nomor: `08xx` → `628xx`, buang spasi dan simbol.
- Klik tombol menambah `wa_click_count` pada properti lewat endpoint ringan (non-blocking, tidak menunda pembukaan WhatsApp).

**FR-05 Form hubungi (inquiry)**
- Field: nama, nomor WhatsApp, email (opsional), pesan, checkbox persetujuan. Tersimpan di tabel `inquiries` dan muncul di admin.
- Perlindungan spam: **honeypot field** + pembatasan laju (maks. 5 kiriman/jam per IP, simpan hash IP, bukan IP mentah).
- Setelah kirim: pesan sukses dan tautan "Lanjutkan via WhatsApp".

**FR-06 Titip Properti `/titip-properti`**
- Form: nama, nomor WhatsApp, email (opsional), jenis properti, jual/sewa, kota, alamat singkat, perkiraan harga (opsional), deskripsi singkat, persetujuan data pribadi.
- Tersimpan di `owner_submissions`. Spam protection sama seperti FR-05.
- Halaman berisi penjelasan alur ("Anda titip → kami survei → kami pasarkan → deal") dan FAQ singkat.

**FR-07 Halaman statis**: `/tentang`, `/kontak` (alamat, jam kerja, peta, WhatsApp), `/kebijakan-privasi`, `/syarat-ketentuan`. Isi awal berupa draf placeholder yang diberi catatan "perlu ditinjau konsultan hukum".

**FR-08 Halaman error**: 404 dan 500 dengan tautan kembali dan pencarian. Properti tak ditemukan memunculkan 404 yang bermakna.

### 5.2 Panel admin `/admin`

**FR-10 Autentikasi**
- Login email + password. Seluruh rute `/admin/*` dilindungi (middleware **dan** pengecekan di server tiap aksi). Sesi kedaluwarsa wajar. Tidak ada pendaftaran publik.
- Admin pertama dibuat lewat script seed memakai variabel env (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`).

**FR-11 Peran & izin**

| Aksi | Admin | Staff |
|---|---|---|
| CRUD listing | ✅ semua | ✅ miliknya + yang ditugaskan |
| Lihat data internal pemilik | ✅ | ✅ pada listing yang bisa diaksesnya |
| Lihat/kelola leads | ✅ semua | ✅ yang ditugaskan + belum ditugaskan |
| Komisi | ✅ | ❌ |
| Kelola staff & pengaturan situs | ✅ | ❌ |
| Hapus permanen | ✅ | ❌ (hanya arsip) |

**FR-12 Daftar listing admin**: tabel dengan pencarian, filter status/jenis/mode/staff, urutkan, paginasi, aksi cepat (ubah status, unggulkan, arsipkan). Menampilkan jumlah dilihat dan klik WhatsApp.

**FR-13 Form listing (buat/ubah)**
- Form bertahap/tab: **Info Dasar → Lokasi → Spesifikasi → Foto → Data Internal → Publikasi**.
- Field spesifikasi tampil dinamis sesuai jenis (dari registry, bagian 4).
- Validasi dengan Zod (klien dan server). Simpan sebagai **draft** kapan saja.
- **Syarat publikasi**: judul, jenis, mode, harga, kota, minimal 1 foto, serta koordinat. Jika kurang, tombol Publikasi menampilkan daftar yang belum lengkap.
- Slug dibuat otomatis dari judul + `short_id` (lihat bagian 10).
- Harga diisi dengan input yang memformat ribuan otomatis (`1.250.000.000`).
- Pemilihan lokasi: pilih provinsi, kota, kecamatan, lalu **geser pin di peta** untuk koordinat.
- Hapus bersifat **soft delete** (`deleted_at`) atau arsip.

**FR-14 Unggah foto**
- Unggah banyak file sekaligus (seret-lepas atau pilih), maksimal 20 foto per listing, 10 MB per file sebelum kompresi.
- **Kompresi di browser** sebelum unggah (maks. 1600 px sisi terpanjang, WebP/JPEG kualitas ±80).
- Atur urutan dengan seret, tandai foto sampul, isi teks alternatif (opsional), hapus foto. Tampilkan progres unggah.
- Simpan di bucket publik `property-images`.

**FR-15 Data internal (tidak publik)**
- **Pemilik**: pilih dari daftar pemilik atau buat baru (nama, telepon, email, catatan). Satu pemilik dapat memiliki banyak properti.
- **Detail kesepakatan** (tabel `property_internal`): harga minimal, persentase komisi, jenis perjanjian (eksklusif/non-eksklusif), tanggal mulai dan berakhir, catatan internal.
- **Dokumen**: unggah sertifikat, PBB, PBG/IMB, KTP, dll. ke bucket **privat** `owner-documents`. Akses lewat *signed URL* berumur pendek.

**FR-16 Status listing**: `draft → published → negotiating → sold | rented`, plus `archived`. Mengubah ke `sold`/`rented` membuka dialog pencatatan komisi (FR-19), yang boleh dilewati lalu diisi kemudian. Jika `published_at` kosong, isi saat pertama kali dipublikasikan.

**FR-17 Leads/inquiries**
- Daftar pesan masuk dengan filter status dan properti, serta pencarian.
- Status: `baru → dihubungi → survei → negosiasi → deal | batal`.
- Detail lead: data kontak, properti terkait (tautan), pesan, **catatan aktivitas** (riwayat berurutan, siapa menulis dan kapan), penugasan ke staff, tombol "Buka WhatsApp" dengan pesan pembuka.
- Penanda "Belum ditindaklanjuti > 24 jam" pada lead berstatus `baru`.
- Badge jumlah lead baru di menu.

**FR-18 Titipan properti**
- Daftar kiriman dari form Titip Properti dengan status `baru → dihubungi → disurvei → diterima | ditolak`.
- Tombol **"Jadikan listing draft"**: membuat properti draft dan data pemilik dari kiriman, lalu membuka form listing.

**FR-19 Komisi (khusus admin)**
- Catatan per transaksi: properti, harga deal, persentase komisi, nominal (dihitung otomatis, boleh diubah), tanggal closing, status (`pending`/`dibayar`), catatan.
- Daftar dan ringkasan sederhana (total komisi bulan ini, tahun ini, dan yang belum dibayar). Ekspor CSV.

**FR-20 Pengaturan situs (khusus admin)**: nama brand, logo, nomor WhatsApp utama, telepon, email, alamat, jam kerja, tautan media sosial, jenis properti aktif, teks hero beranda, ID Google Analytics (opsional).

**FR-21 Manajemen staff (khusus admin)**: tambah/nonaktifkan staff (nama, email, telepon WhatsApp, peran), reset password lewat email. Staff nonaktif tidak bisa login tetapi riwayatnya tetap ada.

**FR-22 Dashboard admin `/admin`**: kartu ringkas (listing aktif per status, lead baru, titipan baru, listing yang dilihat paling banyak 30 hari terakhir) dan daftar "perlu tindakan" (lead lama belum dihubungi, listing draft menggantung).

---

## 6. Model Data

Database: **PostgreSQL**. Nama tabel dan kolom `snake_case`. Semua tabel punya `id` (UUID), `created_at`, `updated_at`. Definisikan di `prisma/schema.prisma`.

### 6.1 Enum
- `ListingMode`: `jual`, `sewa`
- `PropertyType`: `rumah`, `kavling`, `apartemen`, `villa`, `kontrakan`, `kos`, `cluster`
- `PropertyStatus`: `draft`, `published`, `negotiating`, `sold`, `rented`, `archived`
- `PricePeriod`: `sekali` (untuk jual), `harian`, `bulanan`, `tahunan`
- `Certificate`: `shm`, `hgb`, `hpl`, `ajb`, `girik`, `strata_title`, `lainnya`
- `UserRole`: `admin`, `staff`
- `LeadStatus`: `baru`, `dihubungi`, `survei`, `negosiasi`, `deal`, `batal`
- `SubmissionStatus`: `baru`, `dihubungi`, `disurvei`, `diterima`, `ditolak`

### 6.2 Tabel

**`profiles`**: `id` (= id user di Supabase Auth), `full_name`, `phone_wa`, `role`, `is_active`.

**`owners`** *(internal)*: `full_name`, `phone`, `email`, `notes`.

**`properties`** *(data publik)*
- Identitas: `short_id` (unik, 8 karakter), `slug`, `title`, `description`
- Klasifikasi: `listing_mode`, `property_type`, `status`
- Harga: `price` (BigInt, rupiah), `price_period`, `price_negotiable` (bool)
- Lokasi: `province`, `city`, `district`, `address_public` (teks area, mis. "Jl. Margonda, Beji"), `latitude`, `longitude`, `show_exact_location` (default `false`)
- Spesifikasi umum *(kolom terindeks untuk filter)*: `land_area_m2`, `building_area_m2`, `bedrooms`, `bathrooms`, `certificate`
- Fleksibel: `attributes` (JSONB, divalidasi per jenis), `facilities` (array teks)
- Penanda: `is_featured`, `is_verified`, `verified_at`
- Relasi: `owner_id`, `assigned_to` (→ profiles), `created_by` (→ profiles), `cover_image_id`
- Statistik: `view_count`, `wa_click_count`
- Waktu: `published_at`, `deleted_at`
- Indeks: `(status, listing_mode, property_type, city)`, `price`, `published_at`, `short_id`

**`property_internal`** *(1:1 dengan properties, TIDAK pernah dikirim ke publik)*: `property_id`, `address_full`, `min_price`, `commission_percent`, `agreement_type` (eksklusif/non_eksklusif), `agreement_start`, `agreement_end`, `internal_notes`.

**`property_images`**: `property_id`, `storage_path`, `alt_text`, `sort_order`, `width`, `height`.

**`owner_documents`**: `property_id`, `doc_type` (sertifikat/pbb/pbg/ktp/lainnya), `storage_path` (bucket privat), `file_name`, `uploaded_by`.

**`inquiries`**: `property_id` (nullable), `name`, `phone`, `email`, `message`, `status`, `assigned_to`, `consent_given_at`, `ip_hash`, `source_url`.

**`inquiry_notes`**: `inquiry_id`, `author_id`, `body`.

**`owner_submissions`**: `name`, `phone`, `email`, `property_type`, `listing_mode`, `city`, `address_text`, `expected_price`, `description`, `status`, `converted_property_id`, `consent_given_at`, `ip_hash`.

**`commissions`**: `property_id`, `inquiry_id` (nullable), `deal_price`, `commission_percent`, `commission_amount`, `closed_at`, `status` (pending/dibayar), `notes`.

**`site_settings`**: `key` (unik), `value` (JSONB).

**`rate_limits`**: `key`, `count`, `window_start` (untuk pembatasan laju form tanpa layanan eksternal).

### 6.3 Aturan data
- Harga selalu disimpan sebagai **integer rupiah** tanpa desimal.
- Nomor telepon disimpan dalam format E.164 tanpa plus (`62812…`).
- Kolom di `properties` hanya boleh berisi data yang aman untuk publik. Data sensitif hanya di `property_internal`, `owners`, dan `owner_documents`.

---

## 7. Format Tampilan Data (helper wajib + unit test)

Buat di `src/lib/format.ts` dan **uji dengan Vitest**:

| Fungsi | Contoh |
|---|---|
| `formatPrice(850_000, 'bulanan')` | `Rp 850 Ribu / bulan` |
| `formatPrice(2_500_000, 'bulanan')` | `Rp 2,5 Juta / bulan` |
| `formatPrice(850_000_000, 'sekali')` | `Rp 850 Juta` |
| `formatPrice(1_250_000_000, 'sekali')` | `Rp 1,25 Miliar` |
| `formatPriceFull(1_250_000_000)` | `Rp 1.250.000.000` |
| `formatArea(120)` | `120 m²` |
| `normalizePhone('0812-3456 789')` | `628123456789` |
| `buildWhatsAppUrl(number, message)` | `https://wa.me/628…?text=…` |
| `pricePerM2(price, area)` | dipakai khusus kavling |

---

## 8. Arsitektur & Tech Stack (default, berubah hanya atas persetujuan pemilik)

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Framework | **Next.js** (App Router, versi stabil terbaru) + **TypeScript** | SSR/ISR untuk SEO |
| UI | **Tailwind CSS** + **shadcn/ui** + ikon `lucide-react` | |
| Form & validasi | `react-hook-form` + **Zod** | Skema dipakai bersama klien dan server |
| Database | **PostgreSQL** via **Supabase** (region Singapura) | |
| ORM | **Prisma** | Skema dan migrasi |
| Auth | **Supabase Auth** (email + password) | Hanya untuk admin/staff |
| Storage | **Supabase Storage**: `property-images` (publik), `owner-documents` (privat) | |
| Peta | **Leaflet** + OpenStreetMap (`react-leaflet`, dimuat dinamis tanpa SSR) | Gratis. Google Maps opsional di fase lanjut |
| Pengujian | **Vitest** (unit), **Playwright** (smoke test alur utama) | |
| Hosting | Vercel (atau alternatif sepadan) + Supabase | Periksa ketentuan paket untuk penggunaan komersial |
| Email (opsional, M5) | Resend atau SMTP biasa | Notifikasi lead baru ke admin |

### 8.1 Prinsip arsitektur
- **Semua akses database dilakukan di sisi server** (Server Components, Server Actions, Route Handlers). Klien tidak mengakses tabel langsung.
- Aktifkan **Row Level Security** di semua tabel dengan kebijakan *deny-all* untuk peran anonim, sebagai lapis pertahanan tambahan.
- Query publik **harus memakai whitelist kolom** (`select` eksplisit), tidak boleh `select *` dari `properties` yang di-join dengan tabel internal.
- Pemisahan lapisan: `lib/db` (akses data), `lib/services` (logika bisnis), komponen UI tidak memanggil Prisma langsung.
- Halaman publik memakai **ISR/cache** dengan revalidasi saat admin menyimpan listing (`revalidatePath`/`revalidateTag`).

### 8.2 Struktur folder yang diharapkan
```
.
├─ CLAUDE.md
├─ README.md
├─ docs/
│  ├─ PRD.md
│  └─ PANDUAN-ADMIN.md          (dibuat di M6)
├─ prisma/
│  ├─ schema.prisma
│  └─ seed.ts
├─ src/
│  ├─ app/
│  │  ├─ (public)/              beranda, dijual/, disewa/, titip-properti/, tentang/, kontak/, dst.
│  │  ├─ admin/                 login/, (panel)/properti, leads, titipan, komisi, staff, pengaturan
│  │  ├─ api/                   track/wa-click, dst.
│  │  ├─ sitemap.ts
│  │  └─ robots.ts
│  ├─ components/               ui/, layout/, property/, admin/, forms/
│  ├─ lib/
│  │  ├─ property-types/        registry per jenis (bagian 4)
│  │  ├─ validators/            skema Zod
│  │  ├─ services/              logika bisnis
│  │  ├─ supabase/              klien server/browser
│  │  ├─ auth.ts, db.ts, format.ts, whatsapp.ts, slug.ts, rate-limit.ts
│  └─ middleware.ts
├─ tests/                       unit + e2e
└─ .env.example
```

### 8.3 Variabel lingkungan (`.env.example`)
```
DATABASE_URL=
DIRECT_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENABLED_PROPERTY_TYPES=rumah,kavling,kontrakan,kos
IP_HASH_SALT=
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
SEED_SITE_URL=
NEXT_PUBLIC_GA_ID=
GOOGLE_SITE_VERIFICATION=
```

---

## 9. Keamanan & Privasi

### 9.1 Umum
- Validasi Zod di server untuk semua mutasi. Escape/sanitasi teks deskripsi (jangan render HTML mentah).
- Cookie sesi `httpOnly`, `secure`, `sameSite=lax`. Header keamanan dasar (CSP yang wajar, `X-Content-Type-Options`, `Referrer-Policy`).
- Pembatasan laju pada form publik dan endpoint login.
- Unggahan: validasi tipe MIME dan ukuran di server, nama file diacak.
- Jangan log data pribadi (nomor telepon, isi pesan) ke konsol produksi.

### 9.2 Data internal pemilik (kritis)
- Tabel `owners`, `property_internal`, `owner_documents`, `commissions` **tidak boleh** muncul di respons halaman publik atau endpoint publik.
- Tambahkan **tes otomatis** yang memastikan respons/props halaman detail publik tidak memuat kata kunci seperti `min_price`, `commission`, `owner`, `internal`.
- Dokumen pemilik hanya lewat *signed URL* berumur pendek, dan hanya untuk pengguna terautentikasi yang berhak.

### 9.3 Privasi data pribadi
- Setiap form publik memiliki **checkbox persetujuan** pengolahan data pribadi dengan tautan ke Kebijakan Privasi. Catat waktu persetujuan.
- Simpan hash IP, bukan IP mentah.
- Siapkan halaman Kebijakan Privasi yang menjelaskan data apa yang dikumpulkan dan tujuannya (mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi). **Teks final harus ditinjau konsultan hukum.**

---

## 10. URL & SEO

### 10.1 Struktur URL (huruf kecil, kebab-case)
```
/                                              Beranda
/dijual                                        Semua yang dijual
/dijual/{jenis}                                /dijual/rumah
/dijual/{jenis}/{kota}                         /dijual/rumah/depok
/dijual/{jenis}/{kota}/{slug}                  Detail: /dijual/rumah/depok/rumah-2-lantai-dekat-stasiun-a1b2c3d4
/disewa  ... (pola sama)
/titip-properti   /tentang   /kontak   /kebijakan-privasi   /syarat-ketentuan
/admin/...                                     (noindex)
```
- `slug` = judul yang di-slug-kan + `-` + `short_id`. Pencarian detail memakai `short_id` (bagian akhir slug), jadi judul yang berubah tidak merusak tautan.
- Jika slug di URL berbeda dengan slug terbaru, **redirect 301** ke URL kanonik.
- Segmen dinamis `[mode]` **harus divalidasi** (`dijual`/`disewa`, selain itu `notFound()`) dan tidak boleh bentrok dengan rute statis seperti `/tentang` atau `/admin`.

### 10.2 Persyaratan SEO
- `generateMetadata` di setiap halaman: judul unik (format `{Judul} | {Brand}`), deskripsi, canonical, Open Graph + Twitter card (gambar sampul listing).
- `sitemap.xml` dinamis (halaman statis, kategori, semua listing publik) dan `robots.txt` (blokir `/admin`).
- **JSON-LD** di halaman detail (schema.org `RealEstateListing`/`Offer` dengan harga, lokasi, gambar) dan `BreadcrumbList`.
- Heading hierarki benar (satu `h1` per halaman), teks alternatif gambar, tautan internal ke listing terkait.
- Halaman filter dengan kombinasi acak (query string) memakai `canonical` ke halaman dasar atau `noindex`, agar tidak menimbulkan duplikasi.

---

## 11. Desain & UX

- **Mobile-first**, kontainer maks. ±1200 px di desktop. Target sentuh ≥ 44 px.
- Kesan: **tepercaya, bersih, hangat**. Hindari tampilan templat generik. Foto properti adalah pusat perhatian.
- Palet: satu warna utama + satu warna aksen + netral. **Tanyakan warna/logo brand ke pemilik** (bagian 16). Sebelum ada, pakai palet netral dengan aksen hijau tua atau biru tua, ditempatkan sebagai *design tokens* (variabel CSS/Tailwind) agar mudah diganti.
- Tipografi: satu font sans yang nyaman dibaca (via `next/font`), ukuran dasar 16 px.
- Komponen konsisten lewat shadcn/ui. Sediakan status *loading* (skeleton), *empty*, dan *error* di setiap daftar.
- Aksesibilitas: kontras WCAG AA, navigasi keyboard, label form, `alt` gambar, fokus terlihat.
- Admin: fungsional dan cepat, tabel yang dapat dipakai di tablet. Tidak perlu mewah, yang penting efisien.
- Gunakan **Bahasa Indonesia** dengan sapaan konsisten ("Anda"). Contoh microcopy: "Hubungi via WhatsApp", "Titip Properti Anda", "Properti ini sudah terjual".

---

## 12. Persyaratan Non-Fungsional

| Aspek | Target |
|---|---|
| Performa | Lighthouse mobile Performance ≥ 85; LCP < 2,5 s; CLS < 0,1 |
| Gambar | `next/image`, `sizes` benar, lazy loading, format modern |
| SEO | Lighthouse SEO ≥ 90 |
| Aksesibilitas | Lighthouse Accessibility ≥ 90 |
| Kompatibilitas | Chrome, Safari (iOS), Firefox, Edge dua versi terakhir; layar 360 px sampai desktop |
| Keandalan | Backup database terjadwal (aktifkan di Supabase); halaman error ramah |
| Kualitas kode | ESLint + Prettier, TypeScript strict, tanpa peringatan build |
| Observabilitas | Log error server; (opsional) Sentry |
| Analitik | GA4 atau Plausible via env, hanya aktif jika ID diisi |

---

## 13. Roadmap Implementasi (Milestone & Task)

> Tiap task dirancang muat dalam **satu sesi kerja**. Kerjakan berurutan. Setiap task: lint + build lolos → commit → centang di bagian 15.

### M0 — Fondasi Proyek
- **M0.1** Inisialisasi Next.js + TypeScript + Tailwind + ESLint + Prettier; pasang shadcn/ui; susun struktur folder (8.2); `.env.example`; `README.md` berisi cara menjalankan; buat `CLAUDE.md` (lihat Lampiran A).
- **M0.2** Layout publik dasar (header, footer, navigasi mobile), design tokens, font, komponen dasar. Tambahkan `src/lib/format.ts` + **unit test** (bagian 7).
- **M0.3** Pasang Prisma + koneksi Supabase; tanyakan kredensial ke pemilik bila belum ada. Siapkan `ENABLED_PROPERTY_TYPES`.
- **DoD M0**: `npm run dev`, `lint`, `build`, `test` semua berjalan; halaman beranda kosong tampil dengan layout.

### M1 — Database, Auth, Seed
- **M1.1** Tulis `schema.prisma` sesuai bagian 6, jalankan migrasi, aktifkan RLS deny-all (SQL migrasi).
- **M1.2** Registry jenis properti (bagian 4) dengan skema Zod dan definisi field/filter untuk **jenis yang aktif**.
- **M1.3** Auth admin (login/logout), middleware pelindung `/admin`, helper `requireRole()`, script seed admin.
- **M1.4** Bucket storage + helper unggah/hapus + *signed URL*; script seed **12 listing dummy** (campuran jenis aktif, ditandai `[DUMMY]` pada judul, gambar placeholder).
- **DoD M1**: login admin berhasil; data seed terlihat lewat Prisma Studio; rute `/admin` menolak pengguna tanpa sesi.

### M2 — Admin: Manajemen Listing
- **M2.1** Daftar listing admin (FR-12) + kerangka layout admin (sidebar, header).
- **M2.2** Form listing tab **Info Dasar + Spesifikasi dinamis** (FR-13, tanpa foto/peta), simpan draft, validasi, slug + `short_id`.
- **M2.3** Unggah foto (FR-14): kompresi, urut, sampul, hapus.
- **M2.4** Lokasi: pemilihan wilayah + peta Leaflet dengan pin yang bisa digeser, opsi `show_exact_location`.
- **M2.5** Data internal (FR-15): pemilik, kesepakatan, dokumen privat.
- **M2.6** Status & publikasi (FR-16) dengan validasi syarat publikasi, unggulan/verified, soft delete/arsip, revalidasi cache.
- **DoD M2**: admin dapat membuat listing lengkap dari nol, mempublikasikannya, lalu mengubah statusnya. Staff hanya melihat yang berhak.

### M3 — Situs Publik
- **M3.1** Beranda (FR-01) dengan data nyata dari database.
- **M3.2** Halaman daftar + filter + urutan + paginasi (FR-02), SSR dan sinkron query string.
- **M3.3** Halaman detail (FR-03): galeri, spesifikasi per jenis, peta, listing terkait, status sold/rented.
- **M3.4** CTA WhatsApp + CTA sticky mobile + penghitung klik (FR-04), penghitung `view_count`.
- **DoD M3**: alur pencari "beranda → filter → detail → klik WhatsApp" berjalan mulus di layar 360 px.

### M4 — Leads & Titip Properti
- **M4.1** Form inquiry di detail properti (FR-05) + honeypot + rate limit + tersimpan.
- **M4.2** Halaman admin leads (FR-17): daftar, detail, status, catatan aktivitas, penugasan.
- **M4.3** Form `/titip-properti` publik (FR-06) + penyimpanan.
- **M4.4** Admin titipan properti (FR-18) + tombol "Jadikan listing draft".
- **DoD M4**: pesan dari pengunjung muncul di admin; titipan bisa diubah menjadi draft listing.

### M5 — Komisi, Pengaturan, SEO, Polesan
- **M5.1** Komisi (FR-19) + dialog saat status jadi sold/rented + ekspor CSV.
- **M5.2** Pengaturan situs (FR-20) dan manajemen staff (FR-21).
- **M5.3** Dashboard admin (FR-22).
- **M5.4** SEO (bagian 10.2): metadata, sitemap, robots, JSON-LD, halaman statis (FR-07), halaman error (FR-08).
- **M5.5** Polesan: skeleton/empty state, aksesibilitas, optimasi gambar, analitik opsional, notifikasi email lead baru (opsional).
- **DoD M5**: seluruh FR terpenuhi; Lighthouse sesuai target di bagian 12.

### M6 — QA & Peluncuran
- **M6.1** Tes: unit (format, validator, filter) dan **Playwright smoke test** (alur pencari, kirim inquiry, login admin, buat listing). Tes kebocoran data internal (9.2).
- **M6.2** Audit keamanan sesuai bagian 9; audit Lighthouse; perbaiki temuan.
- **M6.3** Siapkan produksi: proyek Supabase produksi, variabel env, deploy, domain, HTTPS, hapus seed dummy, buat admin sungguhan.
- **M6.4** Tulis `docs/PANDUAN-ADMIN.md` (bahasa Indonesia, langkah bergambar sederhana: cara menambah listing, mengelola leads, mencatat komisi); daftarkan ke Google Search Console dan kirim sitemap.
- **DoD M6**: situs live di domain pemilik; panduan admin selesai; checklist peluncuran (bagian 14) tercentang.

---

## 14. Checklist Pengujian & Peluncuran

**Fungsional**
- [ ] Buat, ubah, publikasi, dan arsipkan listing untuk tiap jenis aktif
- [ ] Filter dan urutan menghasilkan data benar; URL dapat dibagikan
- [ ] Listing `sold`/`rented` tidak muncul di daftar, tetapi URL detail masih terbuka dengan banner
- [ ] Tombol WhatsApp menyertakan judul dan URL yang benar; nomor ternormalisasi
- [ ] Form inquiry dan titip properti tersimpan, tahan spam (honeypot + rate limit)
- [ ] Alur lead: status, catatan, penugasan
- [ ] Peran staff vs admin sesuai tabel FR-11

**Keamanan**
- [x] Tidak ada data internal di HTML/JSON halaman publik (tes otomatis lulus)
- [x] `/admin/*` tidak bisa diakses tanpa login; aksi server mengecek peran
- [x] Bucket dokumen privat tidak dapat diakses tanpa *signed URL*
- [x] Tidak ada rahasia di repositori; `.env.example` lengkap

**Kualitas**
- [ ] Lighthouse mobile memenuhi target di halaman beranda, daftar, dan detail
- [ ] Teruji di layar 360 px, tablet, desktop; Safari iOS dan Chrome Android
- [x] Semua halaman punya metadata, sitemap valid, robots benar
- [x] Halaman 404/500 berfungsi
- [ ] Data dummy sudah dihapus; kebijakan privasi dan syarat dari pemilik/konsultan hukum sudah terpasang

---

## 15. Progress Tracker (Claude Code wajib memperbarui)

- [x] **M0** Fondasi: [x] M0.1  [x] M0.2  [x] M0.3
- [x] **M1** Database/Auth: [x] M1.1  [x] M1.2  [x] M1.3  [x] M1.4
- [x] **M2** Admin listing: [x] M2.1  [x] M2.2  [x] M2.3  [x] M2.4  [x] M2.5  [x] M2.6
- [x] **M3** Situs publik: [x] M3.1  [x] M3.2  [x] M3.3  [x] M3.4
- [x] **M4** Leads & titip: [x] M4.1  [x] M4.2  [x] M4.3  [x] M4.4
- [x] **M5** Komisi/SEO/polesan: [x] M5.1  [x] M5.2  [x] M5.3  [x] M5.4  [x] M5.5
- [ ] **M6** QA & rilis: [x] M6.1  [x] M6.2  [x] M6.3  [x] M6.4

**Catatan keputusan & masalah terbuka** *(tambahkan di sini selama pengerjaan)*:
- M0.1 (18 Des 2026): Next.js 16.5 + React 19.3 + Tailwind 4 + shadcn/ui (preset Nova, base Radix). shadcn versi ini memakai paket `cn` (pengganti clsx + tailwind-merge).
- Next.js 16 mengganti `middleware.ts` menjadi `proxy.ts`; di M1.3 pelindung `/admin` dibuat sebagai `src/proxy.ts` (fungsinya sama dengan yang dimaksud bagian 8.2).
- `@types/node` dinaikkan ke ^24 agar kompatibel dengan Vitest 5. `npm run test` memakai `--passWithNoTests` sampai unit test pertama ditambahkan di M0.2.
- `AGENTS.md` dibuat otomatis oleh Next.js dan ikut di-commit (akan dibuat ulang oleh `next dev`).
- M0.2 (18 Des 2026): palet placeholder (primer hijau tua, aksen amber, netral hangat) sebagai CSS variables di `globals.css`; font Plus Jakarta Sans. Ukuran tombol shadcn default dinaikkan (h-10/h-11) demi target sentuh ≥ 44 px. Data kontak sementara di `src/lib/site-config.ts` (WA placeholder `6281234567890`, telepon/email/alamat kosong dan disembunyikan) sampai `site_settings` ada di M1. Halaman publik berada di route group `src/app/(public)`. `--passWithNoTests` dihapus dari `npm run test`.
- M0.3 (18 Des 2026): Prisma **7.10.1** (stabil; tag `latest` di npm menunjuk ke 8.0.0-rc, sengaja tidak dipakai) dengan driver adapter `@prisma/adapter-pg`. Konfigurasi CLI di `prisma.config.ts` (memuat `.env.local`, migrasi memakai `DIRECT_URL`); aplikasi memakai `DATABASE_URL` (pooler) lewat `getDb()` di `src/lib/db.ts`. Client di-generate ke `src/generated/prisma` (di-gitignore, dibuat ulang lewat `postinstall`). Env server divalidasi Zod di `src/lib/env.ts`. `ENABLED_PROPERTY_TYPES` di-parse oleh `src/lib/property-types/codes.ts` (kode tak dikenal = error). Koneksi teruji (lihat catatan berikut).
- M0.3 selesai (18 Des 2026): project Supabase `darsatara` (ref `owidwcuzhlnwovbtcrrd`, region **ap-southeast-1 Singapura**, paket Free, Postgres 17) dibuat lewat Supabase CLI. Kedua koneksi teruji: `DIRECT_URL` (session pooler 5432) dan `DATABASE_URL` (transaction pooler 6543). `NEXT_PUBLIC_SUPABASE_ANON_KEY` berisi kunci **publishable** (`sb_publishable_…`) dan `SUPABASE_SERVICE_ROLE_KEY` berisi kunci **secret** (`sb_secret_…`), format kunci baru Supabase; nama variabel tetap sesuai bagian 8.3. Password DB dibuat acak dan hanya ada di `.env.local`. Di organisasi yang sama ada project lain (region Mumbai) yang tidak dipakai proyek ini; project Irlandia `fttsmmnfdpoomvvtjdju` berada di akun lain dan juga tidak dipakai. Paket Free menjeda project setelah sekitar 7 hari tanpa aktivitas.
- M1.1 (18 Des 2026): 12 tabel + 11 enum dari bagian 6 dimigrasikan (`prisma/migrations/*_init`). Nama Prisma camelCase dipetakan ke `snake_case` di Postgres. Enum tambahan untuk kolom yang nilainya sudah ditentukan PRD: `agreement_type`, `owner_doc_type`, `commission_status`. `id` UUID memakai `gen_random_uuid()` (kecuali `profiles.id` = id user Supabase Auth). Uang `BIGINT`, luas `NUMERIC(12,2)`, koordinat `NUMERIC(9,6)`. RLS deny-all (tanpa policy) aktif di semua tabel termasuk `_prisma_migrations`; teruji lewat REST API: peran anonim tidak bisa membaca baris yang ada maupun menulis. Prisma tetap bisa akses karena terhubung sebagai pemilik tabel.
- M1.2 (18 Des 2026): registry di `src/lib/property-types/` (rumah, kavling, kontrakan, kos). Field atribut ditulis sekali per jenis; skema Zod (`strictObject`, kunci asing ditolak) dibentuk otomatis dari field tersebut, plus aturan lintas-field bila perlu (kos: kamar tersedia ≤ jumlah kamar). Tiap jenis juga mendefinisikan mode + periode harga yang diizinkan, kolom umum yang relevan, filter khusus, dan chip spesifikasi untuk kartu. Pilihan yang tidak dirinci PRD dan saya tetapkan sendiri (mudah diubah): `orientation` = 8 arah mata angin; `parking` kos = tidak ada/motor/motor & mobil; `land_shape`, `contour`, `zoning` = teks bebas; kos `gender` wajib diisi. Periode sewa rumah/kontrakan/kos: bulanan & tahunan. Jenis aktif tanpa file registry (apartemen, villa, cluster) langsung error saat dipakai.
- M1.3 (18 Des 2026): Supabase Auth via `@supabase/ssr` (hanya di server; cookie sesi `httpOnly`, `secure` di produksi, `sameSite=lax`). Lapis 1: `src/proxy.ts` (refresh sesi + redirect `/admin/*` ke `/admin/login?next=`). Lapis 2: `requireUser()`/`requireRole()` di `src/lib/auth.ts`, dipanggil layout panel dan tiap halaman/aksi; profil harus ada dan `is_active`, jika tidak sesi dihapus lewat `/admin/keluar`. Sesuai Cache Components, pembacaan sesi ada di dalam `<Suspense>`. Login dibatasi 10 percobaan/15 menit per hash IP (`src/lib/rate-limit.ts`, tabel `rate_limits`, atomik). Env baru `IP_HASH_SALT`. Seed admin: `npm run db:seed-admin` (idempoten; user yang sudah ada tidak diubah password-nya). Diuji end-to-end di build produksi dengan akun sementara yang sudah dihapus. Admin asli sudah dibuat (lihat catatan M1.4).
- Catatan: CLI Supabase menampilkan kunci secret tersamar kecuali memakai `--reveal`; `.env.local` sudah memakai kunci lengkap.
- M1.4 (18 Des 2026): bucket `property-images` (publik, maks. 5 MB/file, webp/jpeg/png) dan `owner-documents` (privat, maks. 10 MB, pdf/gambar) dibuat lewat `npm run db:setup-storage` (idempoten). Helper di `src/lib/storage.ts`: unggah dengan cek tipe dari *magic bytes* (MIME dari klien tidak dipercaya) + nama file acak, hapus, *signed URL* dokumen 60 detik. Teruji: URL publik dan peran anonim tidak bisa membuka dokumen; hanya *signed URL* server yang berhasil. Slug/short_id di `src/lib/slug.ts` (8 karakter tanpa huruf mirip). Seed `npm run db:seed` membuat 12 listing `[DUMMY]` (rumah 4, kavling 3, kontrakan 2, kos 3; status campur termasuk draft, negotiating, sold) dengan 3 foto placeholder buatan lokal (sharp, tanpa unduhan) dan data internal di 2 listing untuk uji kebocoran nanti; `npm run db:seed -- --clean` menghapus semua data dummy (checklist rilis). Diuji dengan admin sementara, lalu semua data uji dihapus. Admin asli dibuat 18 Des 2026 (email ada di `SEED_ADMIN_EMAIL`, `.env.local`) dan 12 listing dummy sudah di-seed; login teruji di build produksi.
- M2.1 (18 Des 2026): kerangka panel admin (sidebar di layar ≥ lg, menu *sheet* di mobile; menu yang belum dibangun tampil abu-abu "Segera", menu khusus admin disembunyikan dari staff). Daftar `/admin/properti`: filter lewat form GET (query string, bisa dibagikan) divalidasi Zod di `src/lib/validators/admin-property-list.ts` (nilai tidak valid diabaikan, bukan error); query di `src/lib/services/admin-properties.ts` dengan `select` eksplisit dan cakupan FR-11 (staff: buatannya + yang ditugaskan; `deleted_at` selalu disaring). Default menyembunyikan listing `archived` (tampil lewat filter Status). Pencarian: judul, kota, kecamatan, atau `short_id`. 20 baris per halaman. Aksi cepat: unggulkan/batal dan arsipkan/pulihkan (pulihkan = kembali ke `draft`; arsip melepas unggulan). **Ubah status cepat** sengaja ditunda ke M2.6 karena butuh validasi syarat publikasi (FR-13/FR-16) dan dialog komisi; revalidasi cache publik juga menyusul (halaman publik belum ada). Judul belum bisa diklik dan tombol "Tambah listing" belum ada sampai form M2.2. Teruji: query/filter/akses staff lewat skrip ke DB, render halaman dengan sesi admin di build produksi.
- M2.2 (18 Des 2026): `/admin/properti/baru` dan `/admin/properti/[id]` memakai `react-hook-form` + `@hookform/resolvers` (sesuai stack bagian 8). Satu skema Zod `src/lib/validators/property-form.ts` dipakai di browser dan diulang di server action; nilai form berupa string lalu diubah ke tipe DB. Angka memakai notasi Indonesia (titik = ribuan, koma = desimal); harga diketik dengan pemisah ribuan otomatis. Field Spesifikasi (kolom umum + atribut registry) tampil sesuai jenis; ganti jenis mengosongkan atribut, dan server hanya menyimpan atribut milik jenis tersebut. Atribut boolean berupa pilihan Ya/Tidak/Belum diisi agar "tidak diisi" berbeda dari "tidak". Mode dan periode harga dibatasi registry. Keputusan draf: harga kosong disimpan `0` (= belum diisi; syarat publikasi di M2.6 menolak 0); `province`/`city`/`district` disimpan string kosong sampai tab Lokasi (M2.4) karena kolomnya NOT NULL. Atribut wajib registry (mis. kos `gender`) tetap wajib walau draf. Slug dibuat ulang dari judul setiap simpan, `short_id` tetap. Staff: listing buatannya otomatis ditugaskan ke dirinya dan tidak bisa mengubah penugasan; admin memilih staff aktif. Ganti ke jenis yang tidak aktif ditolak server. Listing yang tidak bisa diakses = 404. Teruji: unit test skema, create/update/akses lewat skrip ke DB (data uji dihapus), render halaman dengan sesi admin. **Belum diuji klik langsung di browser** (perilaku form di klien).
- M2.3 (18 Des 2026): tab **Foto** di halaman ubah listing (pada listing baru tab ini nonaktif sampai draf disimpan). Foto dikompres di browser (canvas, sisi terpanjang maks. 1600 px, WebP 80%, fallback JPEG bila browser tidak mendukung WebP; file asli maks. 10 MB, hanya JPG/PNG/WebP, HEIC belum didukung). Unggah lewat route handler `POST /api/admin/properti/[id]/foto` (bukan server action) agar progres bisa ditampilkan via XHR; satu file per request, sesi + akses FR-11 dicek, tipe dicek dari *magic bytes*, maks. 5 MB setelah kompresi (aman untuk batas body 4,5 MB Vercel karena hasil kompresi jauh lebih kecil). Diunggah berurutan; batas 20 foto dicek server (dua tab yang mengunggah bersamaan secara teori bisa sedikit melewati batas, diterima untuk sekarang). Urutan: seret (desktop) atau tombol panah (sentuh/keyboard), disimpan langsung. Sampul = `cover_image_id`; foto pertama otomatis jadi sampul, dan bila sampul dihapus, foto urutan pertama menggantikan. Teks alternatif disimpan saat kolom ditinggalkan. Tab Foto berada di luar elemen `<form>` listing supaya tombol/Enter di sana tidak memicu simpan form. `next.config.ts`: `images.remotePatterns` untuk bucket publik Supabase. `storage-rules.ts` kini memakai `crypto.randomUUID()` global agar bisa diimpor di klien. Teruji: route (401 tanpa sesi, file palsu ditolak, unggah sukses, URL publik + `next/image` 200), urut/sampul/alt/hapus/batas 20/akses staff lewat skrip ke DB, data uji dihapus. **Kompresi di browser belum diuji klik langsung.**
- M2.4 (18 Des 2026): tab **Lokasi** di form listing (disimpan bersama tombol simpan form). Wilayah dari data resmi **Kepmendagri No 300.2.2-2138 Tahun 2025** (repo `cahyadsn/wilayah`, lisensi MIT; disetujui pemilik: seluruh Indonesia): 38 provinsi, 514 kab/kota, 7.285 kecamatan di `src/lib/regions/data.json` (±130 KB, *server-only*), dibuat ulang lewat `npx tsx scripts/build-regions.ts <wilayah.sql> <wilayah_level_1_2.sql>`. Halaman mengirim provinsi + kota sebagai props; kecamatan diambil per kota lewat `GET /api/admin/wilayah` (wajib sesi). Nama disimpan apa adanya dari daftar resmi, kecuali "Kota/Kabupaten Administrasi …" disingkat ("Jakarta Selatan", "Kepulauan Seribu") dan "DKI Jakarta"/"DI Yogyakarta". Kota disimpan dengan awalan **"Kota …"/"Kabupaten …"** karena Kota Bogor dan Kabupaten Bogor berbeda; nama kota di seed dan 12 listing dummy di DB sudah disesuaikan. Server menolak rantai provinsi → kota → kecamatan yang tidak ada di daftar; nilai lama yang tidak ada di daftar tetap terlihat (ditandai "lama") supaya bisa dipilih ulang. Peta: Leaflet 1.9.4 + react-leaflet 5 (stack bagian 8; ±150 KB, chunk terpisah, baru dimuat saat tab Lokasi dibuka), ubin OpenStreetMap dengan atribusi. Klik peta untuk menaruh pin, geser untuk menyesuaikan; koordinat juga bisa diketik atau ditempel "lat, lng" dari Google Maps; dibatasi kotak wilayah Indonesia, dibulatkan 6 desimal. Peta berpusat di ibu kota kota/provinsi yang dipilih; ada peringatan bila pin > 80 km dari kota. `show_exact_location` default mati; saat mati, peta admin menampilkan lingkaran ±500 m seperti nanti di publik. Alamat area (`address_public`) diberi petunjuk agar tidak menulis nomor rumah. Semua isian lokasi opsional saat draf; kota + koordinat diwajibkan oleh syarat publikasi di M2.6. Teruji: unit test skema + wilayah, endpoint kecamatan (401 tanpa sesi, 404 pasangan salah), render halaman dengan sesi admin sementara di build produksi, simpan/baca/tolak/kosongkan lokasi lewat layanan; akun dan data uji dihapus. **Peta (klik/geser pin) belum diuji klik langsung di browser.**
- M2.5 (19 Des 2026): tab **Data Internal** di halaman ubah listing (nonaktif pada listing baru sampai draf disimpan), di luar elemen `<form>` listing; tiga bagian disimpan sendiri-sendiri. **Pemilik**: cari (nama/telepon) dan pilih, buat baru (langsung terhubung), ubah data pemilik terhubung (berlaku di semua listingnya), lepas (data pemilik tidak dihapus). Telepon disimpan E.164 tanpa plus. Admin bisa memilih semua pemilik; **staff hanya pemilik dari listing dalam cakupannya** (agar kontak pemilik lain tidak terbuka; konsekuensinya bisa ada pemilik ganda antar-staff). **Kesepakatan** (`property_internal`, upsert): alamat lengkap, harga minimal (format ribuan), komisi % (0–100, maks. 2 desimal, koma), jenis perjanjian, tanggal mulai/berakhir (berakhir ≥ mulai), catatan. **Dokumen**: jenis (sertifikat/PBB/PBG-IMB/KTP/lainnya), PDF/JPG/PNG/WebP maks. 10 MB, maks. 30 dokumen per listing (batas saya tetapkan). Karena 10 MB melebihi batas body 4,5 MB Vercel, browser mengunggah **langsung ke Supabase lewat signed upload URL** sekali pakai yang dibuat server (setelah cek sesi + akses); lalu server mengunduh objeknya, memeriksa ukuran + *magic bytes* + kecocokan ekstensi, dan menghapusnya bila gagal sebelum mencatat baris. Lihat/unduh lewat *signed URL* 60 detik. Hapus dokumen: admin semua, staff hanya yang ia unggah. `RupiahInput` dipindah ke `src/components/admin/rupiah-input.tsx`. Teruji: unit test validator; skrip ke DB + Storage (cakupan staff untuk cari/hubungkan/ubah/baca, simpan-baca kesepakatan, unggah nyata lewat signed URL, file PNG berekstensi .pdf ditolak dan dihapus, signed URL berhasil sementara URL publik gagal, aturan hapus dokumen); render halaman dengan sesi admin sementara di build produksi (200; tanpa sesi 307 ke login). Akun dan data uji dihapus. **UI tab (unggah dari browser, cari pemilik) belum diuji klik langsung.**
- M2.6 (19 Des 2026): tab **Publikasi** (di luar `<form>`, data dibaca ulang tiap tab dibuka) dan **ubah status cepat** (dropdown) di tabel daftar. Aturan murni di `src/lib/publish-rules.ts` (+ unit test). Status publik = published, negotiating, sold, rented (sold/rented tetap tampil dengan label, FR-03); draft dan archived tersembunyi. Transisi: draft → tayang/arsip; tayang ↔ negosiasi → terjual (mode jual) / tersewa (mode sewa) / draf / arsip; terjual/tersewa bisa dibuka lagi (tayang/negosiasi) atau diarsip; arsip → draf saja. Status publik mewajibkan syarat FR-13 (judul, jenis, mode, harga > 0, kota, ≥ 1 foto, koordinat); bila kurang, server mengembalikan daftar yang belum lengkap dan UI menampilkannya. `published_at` diisi sekali saat pertama tayang. Update status memakai pengecekan status lama (cegah balapan dua tab). Keluar dari status publik (draf/arsip) melepas **unggulan**; unggulan hanya untuk status publik. **Terverifikasi** (`is_verified` + `verified_at`) hanya admin (keputusan saya: lencana ini menjamin listing ke publik). **Hapus** = soft delete `deleted_at`, hanya admin (FR-11; staff hanya arsip); foto/dokumen/data internal tetap tersimpan. Revalidasi: tag cache `listings` dan `listing:{id}` (`src/lib/cache-tags.ts`) di-*expire* (`revalidateTag(tag, { expire: 0 })` agar listing yang diarsip/terjual tidak tampil basi) setelah simpan form, perubahan foto, status, penanda, dan hapus; halaman publik M3 wajib memberi tag ini pada query yang di-cache. **Dialog pencatatan komisi** saat terjual/tersewa (FR-16 → FR-19) dikerjakan di M5.1 sesuai roadmap; sementara tab Publikasi menampilkan catatan. Teruji: unit test aturan; skrip ke DB (syarat kurang ditolak dengan daftar, alur draf → tayang → negosiasi → tersewa → dibuka lagi → draf → tayang dengan `published_at` tetap, unggulan/verifikasi/hapus sesuai peran, arsip → tayang ditolak, listing terhapus hilang dari admin); render halaman ubah + daftar dengan sesi admin sementara di build produksi (200). Akun dan data uji dihapus. **DoD M2** terpenuhi di tingkat layanan dan render; **alur lengkap belum diuji klik langsung di browser** (disarankan dicoba pemilik sebelum M3).
- **~~Masalah terbuka (kecil)~~ (selesai di M5.3 dengan `await io()`):** `next start` mencatat error "unstable value `Date.now()` while prerendering" dari Supabase Auth (`_loadSession`) di halaman admin (sudah ada sebelum M2.5, juga di `/admin/properti`); halaman tetap tampil normal.

- **Slug kota diputuskan (M3.1, 19 Des 2026):** tanpa kolom baru; slug diturunkan dari nama kota resmi di `src/lib/regions` (`citySlug`/`cityFromSlug`). "Kota X" → `x`; "Kabupaten X" → `x`, kecuali ada "Kota X" dengan nama sama → `kabupaten-x` (26 kasus, mis. `bogor` = Kota Bogor, `kabupaten-bogor`); kota DKI → slug namanya (`jakarta-selatan`). Diuji unik untuk 514 kota/kabupaten dan bisa dibalik. Tampilan lokasi publik memendekkan "Kota Depok" → "Depok" (Kabupaten tetap ditulis lengkap). Bila daftar wilayah resmi diperbarui, slug lama bisa berubah: cek ulang sebelum mengganti `data.json`.
- M3.1 (19 Des 2026): beranda `/` dengan data nyata. Data dari `src/lib/services/public-properties.ts` (`"use cache"`, `cacheTag("listings")`, `cacheLife("hours")`) memakai `select` eksplisit berisi kolom publik saja (PRD 9.2); hanya status `published`/`negotiating`, jenis aktif, tidak terhapus. Halaman diprerender statis (revalidasi 1 jam) dan di-*expire* lewat tag saat admin mengubah listing (M2.6). Isi: hero + pencarian cepat (Beli/Sewa, jenis sesuai mode, kota yang punya listing; menuju pola URL bagian 10.1, kota tanpa jenis → `/dijual?kota={slug}`; tetap bisa dikirim tanpa JavaScript), kartu kategori per jenis aktif × mode dengan jumlah listing ("Segera hadir" bila 0), listing unggulan (maks. 6, disembunyikan bila kosong), listing terbaru (maks. 8, ada keadaan kosong), tiga poin keunggulan (teks umum yang sesuai fitur, tanpa angka/klaim bisnis), ajakan Titip Properti, tombol WhatsApp mengambang (nomor placeholder dari `site-config`). Komponen kartu `src/components/property/property-card.tsx` dipakai ulang di M3.2 (foto sampul via `next/image`, badge Terverifikasi/Unggulan/Negosiasi, harga terformat, lokasi kecamatan + kota, chip spesifikasi dari registry). Teks brand/tagline/WA masih dari `site-config.ts` sampai pengaturan situs (M5.2). **Tautan ke daftar dan detail belum berfungsi (404) sampai M3.2/M3.3.** Teruji: unit test slug kota + URL; build produksi; HTML beranda (11 kartu dari data dummy, tautan sesuai pola, tanpa kata kunci internal seperti `min_price`/`owner`/`commission`/`internal`/`phone`, gambar 200); tangkapan layar 360 px dan 1280 px (tanpa scroll horizontal). LCP/Lighthouse belum diukur (M5.4/M6.2). Revalidasi beranda setelah aksi admin belum diuji klik langsung.

- M3.2 (19 Des 2026): halaman daftar `/dijual`, `/disewa`, `/{mode}/{jenis}`, `/{mode}/{jenis}/{kota}`. Dibuat sebagai folder statis `dijual/` dan `disewa/` (bukan segmen dinamis `[mode]`) sehingga segmen pertama lain langsung 404 asli; keenam rute memakai `src/components/search/listing-route.tsx`. **Penting (Next 16 + Cache Components):** `notFound()`/`redirect()` di dalam `<Suspense>` tidak bisa mengubah status (tetap 200 + `noindex`, redirect sisi klien). Karena itu aturan rute ada di fungsi murni `src/lib/search-routing.ts` yang dipanggil **`src/proxy.ts`** (404 asli untuk jenis tidak aktif/tidak cocok mode, slug kota tak dikenal, URL rusak; 307 dari form ke URL kanonik) dan diulang di halaman sebagai lapis kedua. Slug kota dipindah ke `src/lib/regions/city-slugs.ts` (tanpa `server-only` agar bisa dipakai Proxy). Query string divalidasi `src/lib/validators/public-search.ts` (nilai salah diabaikan, rentang harga terbalik ditukar): `q`, `kota` (hanya di halaman tanpa jenis), `kec`, `hmin`/`hmax`, `lt`/`lb` (luas minimum), `kt`/`km` (minimum), `sertifikat` (khusus dijual), `periode` (khusus disewa), `urut` (terbaru/harga terendah/harga tertinggi/luas terbesar; luas = luas tanah untuk kavling, selain itu luas bangunan lalu tanah), `hal`, plus filter khusus jenis dari registry dengan nama kunci atribut (`gender=putri`, `ac=ya`). Filter umum hanya tampil bila relevan untuk jenis terpilih. **Furnished** tersedia sebagai filter khusus jenis yang punya atribut itu (rumah), tidak di halaman tanpa jenis. Hanya status `published`/`negotiating` (sold/rented tidak masuk daftar). Form filter = GET biasa (jalan tanpa JavaScript); pilihan jenis/kota diarahkan ke path kanonik, ganti kota menghapus kecamatan (input tersembunyi `asal`), filter jenis lama dibuang. Pilihan kota/kecamatan hanya yang punya listing. 12 per halaman; halaman di luar jangkauan menampilkan halaman terakhir. Mobile: panel filter di balik tombol "Filter (n)"; desktop: sidebar. Ada skeleton (Suspense) dan keadaan kosong dengan saran + "Hapus semua filter". Data di-cache per kombinasi filter dengan tag `listings`. Judul halaman sederhana (mis. "Kos disewa di Depok"); metadata lengkap, canonical/noindex untuk kombinasi filter, dan halaman 404 berbahasa Indonesia menyusul di M5.4 (sekarang 404 bawaan Next berbahasa Inggris). Teruji: unit test parser query + keputusan rute; build produksi + curl (filter jenis, atribut, harga, kamar, kota via query, kecamatan, urutan, 404 untuk `/dijual/kos`, `/dijual/villa`, kota tak dikenal, `/jualan`, URL rusak; 307 dari form); tangkapan layar 360 px dan 1280 px.
- M3.4 (19 Des 2026): **nomor WhatsApp agensi 0821-4363-2347** (diberikan pemilik) di `site-config.ts`, dipakai juga untuk tombol Telepon sampai pengaturan situs (M5.2). Detail properti: tombol WhatsApp + Telepon di kartu ringkasan dan **bar CTA sticky** di bawah layar (< 1024 px; halaman diberi ruang bawah agar footer tidak tertutup). Nomor = `phone_wa` staff yang ditugaskan bila aktif dan valid, selain itu nomor agensi (`src/lib/contact.ts`, + unit test); hanya nomor staff yang diambil dari profil, **tidak pernah nomor pemilik**. Pesan FR-04 dengan URL absolut dari `NEXT_PUBLIC_SITE_URL`; listing terjual/tersewa memakai pesan "apakah ada properti serupa?". Penghitung: `POST /api/track/wa-click` (via `sendBeacon`, tidak menunda pembukaan WhatsApp) dan `POST /api/track/view` (sekali per sesi browser). Server: validasi Zod (UUID), abaikan bot/pratinjau tautan, **satu hitungan per pengunjung (hash IP bersalt) per listing** per jendela (view 6 jam, klik WA 1 jam) memakai `rate_limits`, hanya listing publik; selalu membalas 204. Penghitung tidak me-revalidasi cache. Catatan: perubahan `phone_wa` staff baru tampil setelah cache listing kedaluwarsa (maks. 1 jam) atau listing disimpan ulang; baris `rate_limits` untuk pelacakan menumpuk, pembersihan berkala dicatat di bagian 17. Teruji: unit test (117 lolos); build; curl ke server produksi lokal (link wa.me + tel benar, tanpa nomor placeholder/pemilik; view 2× IP sama → 1, IP lain → +1, Googlebot diabaikan, klik WA ganda → 1, input rusak/ID tak dikenal → 204 tanpa efek); tangkapan layar 360 px (bar sticky) dan 1280 px. Penghitung uji dikembalikan ke 0. **DoD M3** terpenuhi; klik nyata di HP belum diuji.
- M4.1 (19 Des 2026): form **"Tanya Properti Ini"** di halaman detail (bagian `#tanya`, plus tombol "Kirim pertanyaan lewat form" di kartu ringkasan); **disembunyikan** pada listing terjual/tersewa dan server menolak inquiry untuk listing yang tidak `published`/`negotiating`. Field: nama, nomor WhatsApp (dinormalisasi ke 62…), email opsional, pesan (10–1000 karakter, terisi kalimat pembuka), checkbox persetujuan dengan tautan Kebijakan Privasi. Validasi Zod di `src/lib/validators/inquiry.ts` (+ unit test), server action `src/app/(public)/inquiry-actions.ts`, layanan `src/lib/services/inquiries.ts`. Tersimpan di `inquiries` dengan status `baru`, `assigned_to` = staff yang ditugaskan pada listing, `consent_given_at`, `ip_hash` (bukan IP mentah), `source_url` dibuat di server. **Spam:** honeypot `website` (bot mendapat pesan sukses palsu, tidak disimpan, tetap memakai kuota) + maks. **5 kiriman/jam per hash IP** (`rate_limits`). Setelah kirim: pesan sukses + tombol "Lanjutkan via WhatsApp". Isian tidak hilang saat validasi gagal; form tetap bisa dikirim tanpa JavaScript. Tampil di admin pada M4.2. **Halaman `/kebijakan-privasi` belum ada (M5.4), jadi tautannya masih 404.** Teruji: unit test (121 lolos); build; kirim form nyata ke server produksi lokal lewat jalur tanpa JS (sukses tersimpan lengkap, validasi menampilkan pesan per field, honeypot tidak tersimpan, kiriman ke-6 dalam satu jam ditolak, properti tak dikenal ditolak, form tidak muncul pada listing terjual); tangkapan layar 360 px. Data uji dihapus (ikut mengembalikan semua `view_count`/`wa_click_count` ke 0). Kirim lewat browser dengan JavaScript belum diuji klik langsung.
- M4.2 (19 Des 2026): menu **Leads** aktif dengan **badge jumlah lead berstatus Baru** (sesuai cakupan pengguna). Daftar `/admin/leads`: filter status, properti (hanya properti yang punya lead dalam cakupan), staff (admin), pencarian nama/email/isi pesan/nomor (format 08… dicocokkan ke 62…), 20 per halaman, penanda **"Belum ditindaklanjuti > 24 jam"** untuk status Baru. Detail `/admin/leads/[id]`: kontak, waktu masuk dan persetujuan, tautan ke listing admin + halaman publik, pesan, tombol **Buka WhatsApp** (pesan pembuka menyebut nama lead, nama staff, brand, dan judul properti) + Telepon, ubah status, penugasan, **catatan aktivitas** berurutan (penulis + waktu). Status bebas dipindah antar-tahap (tim kadang melompati tahap). Perubahan status dan penugasan **otomatis dicatat** sebagai catatan. **Cakupan FR-11:** admin semua lead; staff lead miliknya + yang belum ditugaskan; staff hanya bisa **mengambil** lead kosong atau **melepas** lead sendiri (tidak bisa menyerahkan ke orang lain); staff yang mengubah status lead kosong otomatis menjadi penanggung jawabnya. Aturan murni di `src/lib/lead-status.ts`, validator `src/lib/validators/admin-leads.ts` (+ unit test), layanan `src/lib/services/leads.ts`, aksi `src/app/admin/(panel)/leads/actions.ts`. ID tidak valid/di luar cakupan → halaman 404 (status 200 + `noindex`, keterbatasan Suspense; area admin). Teruji: unit test (125 lolos); build; skrip ke DB dengan 2 staff + 1 admin sementara (15 pemeriksaan cakupan, pencarian, badge, aturan penugasan, pengambilan otomatis, urutan riwayat); render halaman dengan sesi admin di build produksi (daftar, filter, detail, badge "2", tanpa sesi → login); kirim form catatan tanpa JS (tersimpan + pesan sukses); tangkapan layar 1280 px dan 500 px. Akun dan data uji dihapus. Ubah status/penugasan lewat klik di browser belum diuji langsung.
- M4.3 (19 Des 2026): halaman **`/titip-properti`** (statis): pembuka, alur 4 langkah (Anda titip → kami survei → kami pasarkan → deal), form, dan FAQ singkat (`<details>`, tanpa JS). **Teks alur dan FAQ adalah draf umum yang perlu ditinjau pemilik**; sengaja tidak menyebut biaya/komisi/waktu respons (belum diketahui, PRD 16.4). Form: nama, WhatsApp (dinormalisasi 62…), email opsional, pilihan Dijual/Disewakan, jenis properti (hanya jenis aktif yang mendukung pilihan itu; kos hanya sewa), kota/kabupaten (teks bebas dengan saran 514 nama resmi via `<datalist>`), alamat singkat, perkiraan harga (format ribuan, disimpan `BigInt`, opsional), deskripsi, persetujuan data. Validasi Zod `src/lib/validators/owner-submission.ts` (+ unit test; jenis tanpa definisi/nonaktif ditolak di field jenis, mode yang tidak didukung ditolak), aksi `src/app/(public)/titip-actions.ts`, layanan `src/lib/services/owner-submissions.ts`. Tersimpan di `owner_submissions` (status `baru`, `consent_given_at`, `ip_hash`). Spam: honeypot + maks. **5 kiriman/jam per hash IP** (kunci terpisah dari inquiry). Sukses: pesan + "Lanjutkan via WhatsApp" ke nomor agensi. Input teks form publik (juga form inquiry) dibuat setinggi 40 px agar sama dengan dropdown. Tampil di admin pada M4.4. Teruji: unit test (129 lolos); build; kirim form nyata tanpa JS (sukses tersimpan lengkap, validasi per field, kos+jual ditolak, jenis tak dilayani ditolak, honeypot tidak tersimpan, kos+sewa tanpa harga tersimpan, kiriman ke-6/jam ditolak); tangkapan layar 360 px dan 1280 px. Data uji dihapus.
- M4.4 (19 Des 2026): menu **Titipan** aktif dengan badge jumlah titipan berstatus Baru. Daftar `/admin/titipan` (filter status + jenis, cari nama/nomor/email/kota, 20 per halaman, penanda "Sudah jadi listing") dan detail `/admin/titipan/[id]` (semua isian pemilik, waktu persetujuan, Buka WhatsApp dengan pesan pembuka + Telepon, ubah status `baru → dihubungi → disurvei → diterima | ditolak`). **Akses (keputusan saya):** semua anggota tim aktif (admin dan staff) bisa melihat dan menangani titipan, karena titipan belum dimiliki siapa pun; tabel FR-11 tidak mengaturnya. **"Jadikan listing draft"** (satu transaksi, `src/lib/services/admin-submissions.ts`): membuat **pemilik baru** (nama, telepon, email; tidak digabung dengan pemilik lama yang nomornya sama, konsisten dengan M2.5), **listing draft** (judul sementara "{Jenis} dijual/disewakan di {Kota}", harga = perkiraan pemilik atau 0, periode default jenis, provinsi + kota terisi bila nama kota cocok dengan daftar resmi lewat `matchCity` (+ unit test; nama ambigu seperti "Bogor" dibiarkan kosong), kecamatan kosong, staff pembuat otomatis ditugaskan, admin dibiarkan belum ditugaskan), dan data internal (alamat pemilik → alamat lengkap internal; **deskripsi, alamat, kota, dan perkiraan harga pemilik masuk catatan internal, deskripsi publik dikosongkan** agar teks pemilik tidak tayang). Titipan ditandai `diterima` + `converted_property_id`; konversi ganda (klik dua kali / dua orang bersamaan) ditolak tanpa meninggalkan listing yatim. Lalu form listing dibuka. Teruji: unit test (131 lolos); build; skrip ke DB dengan staff + admin sementara (15 pemeriksaan termasuk konversi bersamaan); render daftar/filter/detail dengan sesi admin di build produksi; tombol konversi lewat form tanpa JS (303 → form listing draft); tangkapan layar 1280 px. Data dan akun uji dihapus. **DoD M4** terpenuhi di tingkat layanan dan render; klik langsung di browser belum diuji.
- M5.1 (19 Des 2026): menu **Komisi** aktif, khusus admin (halaman memakai `requireRole("admin")`, layanan `src/lib/services/commissions.ts` juga menolak non-admin; staff yang membuka URL hanya mendapat redirect tanpa data, ekspor CSV memberi 403, tanpa sesi 307 ke login). Daftar `/admin/komisi`: ringkasan **bulan ini, tahun ini** (menurut tanggal closing, zona WIB) dan **belum dibayar** (semua periode), filter status + tahun closing, 500 baris terbaru. **Catat komisi** (`/admin/komisi/baru?properti=…`): pilih listing (semua listing yang belum dihapus, karena komisi bisa dicatat kemudian), form terisi otomatis: harga deal = harga listing, persen = komisi % dari Data Internal, tanggal = hari ini, lead = lead berstatus deal bila ada (pilihan lead hanya dari listing itu, dicek di server). **Nominal** dihitung otomatis (harga × persen, pembulatan ke rupiah terdekat dengan aritmetika bilangan bulat) dan boleh diubah; dikosongkan = kembali ke hitungan. Validasi: harga > 0, persen 0–100 maks. 2 desimal, nominal ≤ harga deal, tanggal closing tidak di masa depan. Ubah + hapus (dengan konfirmasi) di `/admin/komisi/[id]`. **Ekspor CSV** `/admin/komisi/ekspor` mengikuti filter, untuk Excel berbahasa Indonesia (pemisah `;`, desimal koma, UTF-8 BOM, nilai yang diawali `= + - @` diberi `'` agar tidak dijalankan sebagai rumus). **FR-16:** setelah admin mengubah status ke terjual/tersewa (tab Publikasi maupun ubah status cepat di daftar) muncul dialog "Catat komisinya sekarang?" dengan pilihan **Nanti saja**; tab Publikasi listing terjual/tersewa menampilkan tautan ke form komisi. Staff tidak mendapat dialog (komisi khusus admin). Teruji: unit test (139 lolos); build; render halaman dengan sesi admin + staff sementara di build produksi; simpan lewat form tanpa JS (nominal otomatis 2,5% × Rp350 jt = Rp8,75 jt, nominal manual, isian salah ditolak per kolom), ubah, hapus, ringkasan, dan isi CSV; tangkapan layar 1280 px. Data dan akun uji dihapus. **Dialog FR-16 belum diuji klik langsung di browser.**
- M5.2 (19 Des 2026): **Pengaturan situs** `/admin/pengaturan` (khusus admin, FR-20): nama brand, logo, nomor WhatsApp utama, telepon, email, alamat, jam kerja, Instagram/Facebook/TikTok/YouTube (hanya domain resmi masing-masing, disimpan https), judul + teks hero beranda (teks hero juga tampil di footer), jenis properti aktif, ID GA4 opsional. Disimpan per kunci di `site_settings` (JSONB); aturan murni di `src/lib/site-settings.ts` (+ unit test): nilai tersimpan yang tidak valid jatuh ke default, sehingga situs tidak rusak. Default = `site-config.ts` (sekarang hanya cadangan). Dibaca lewat cache bertag `site-settings` (`src/lib/services/site-settings.ts`), di-*expire* saat disimpan; dipakai di header, footer, judul tab, beranda, Titip Properti, login, pesan WA admin, dan nomor WA listing tanpa staff. **Jenis properti aktif:** bila sudah disimpan di pengaturan, nilai ini mengalahkan env `ENABLED_PROPERTY_TYPES` (env tetap jadi cadangan); jenis yang dimatikan hilang dari situs, pencarian, dan form admin, listing-nya tidak dihapus. Proxy tidak bisa memakai `"use cache"`, jadi membaca kunci itu sendiri dengan memo 60 detik per server (URL listing mengikuti perubahan maks. 1 menit). **Logo:** PNG/JPG/WebP maks. 1 MB (SVG ditolak karena bisa berisi skrip; tipe dicek dari *magic bytes*), di bucket publik `property-images/site/`, logo lama dihapus saat diganti; tanpa logo tampil nama brand. **GA4** hanya dipasang di halaman publik, ID divalidasi `G-XXXX`. **Kelola staff** `/admin/staff` (khusus admin, FR-21): daftar (email dari Supabase Auth, WhatsApp, peran, jumlah listing/lead, status Aktif/Belum masuk/Nonaktif, terakhir masuk), **tambah = undangan email** Supabase (`inviteUserByEmail`) untuk membuat password sendiri, ubah nama/WhatsApp/peran (email tidak bisa diubah), **nonaktifkan** = `is_active` false + akun di-*ban* di Supabase Auth (tidak bisa masuk sama sekali; sesi yang sedang terbuka langsung dikeluarkan; riwayat tetap), aktifkan kembali, **kirim email atur password** (juga untuk mengirim ulang undangan). Penjagaan: tidak bisa menonaktifkan/menurunkan peran akun sendiri, dan harus tetap ada minimal satu admin aktif. Perubahan nomor WA/status staff me-*expire* cache listing publik. Tautan email membuka **`/admin/atur-password`** (bisa dibuka tanpa sesi): token sekali pakai dibaca dari fragmen URL di browser lalu dihapus dari address bar, dikirim bersama password baru (8–72 karakter, diulang) ke server action yang memverifikasinya ke Supabase, menolak akun nonaktif, menyimpan password, lalu masuk otomatis (cookie httpOnly). Tidak ada "lupa password" mandiri di halaman login; reset lewat admin sesuai FR-21. **Wajib dilakukan pemilik di Supabase → Authentication → URL Configuration:** Site URL `https://propertimu.vercel.app` dan Redirect URL `https://propertimu.vercel.app/admin/atur-password` (tanpa ini tautan email mengarah ke alamat lain). Pengiriman email memakai SMTP bawaan Supabase yang dibatasi beberapa email per jam; untuk banyak staff sebaiknya pasang SMTP sendiri. Teruji: unit test (145 lolos); build; di build produksi dengan admin + staff sementara: akses (staff dialihkan tanpa data, unggah logo 403, tanpa sesi → login, halaman atur password terbuka); simpan pengaturan lewat form tanpa JS (isian salah ditolak per kolom; sesudah simpan beranda menampilkan judul/teks hero, brand di `<title>`, WA, Instagram, email, alamat, skrip GA; jenis kos dimatikan → kartu kos hilang, `/disewa/kos` 404, kos hilang dari form Titip dan form listing admin); logo (file palsu ditolak, PNG tampil di header lewat `next/image`, penggantian menghapus file lama); staff (ubah nomor WA, nomor salah ditolak, turunkan/nonaktifkan diri sendiri ditolak, nonaktifkan → login ditolak `user_banned` dan sesi lama dikeluarkan, aktifkan kembali → bisa login); atur password dengan tautan pemulihan asli dari Supabase (konfirmasi beda, terlalu pendek, token palsu ditolak; password baru tersimpan, 303 ke `/admin` dengan cookie sesi, login dengan password baru berhasil); tangkapan layar 1280 px. Semua data uji, logo, dan akun sementara dihapus (tabel `site_settings` kembali kosong = memakai default). **Pengiriman email undangan sungguhan belum diuji** (agar kuota email Supabase tidak terpakai untuk alamat palsu); coba sekali dengan email staff asli setelah URL Supabase diatur.
- M5.3 (19 Des 2026): **Dasbor `/admin`** (FR-22), cakupan sama dengan daftar yang ditautkan (FR-11: admin semua; staff listing buatan/tugasnya, lead miliknya + yang belum ditugaskan; titipan semua tim, sesuai keputusan M4.4). Kartu: lead baru, titipan baru, lead berstatus Baru > 24 jam, draf tidak diubah > 7 hari (batas saya tetapkan, `src/lib/dashboard.ts` + unit test), jumlah listing per status (tayang, negosiasi, draf, terjual, tersewa); setiap kartu menuju daftar yang sudah difilter. **Perlu tindakan:** maks. 8 lead terlama yang belum dihubungi (nama, properti, penanggung jawab untuk admin, umur) dan 8 draf menggantung. **Paling banyak dilihat 30 hari terakhir** (top 5, dilihat + klik WA): kolom `view_count` hanya total sejak tayang, jadi ditambah tabel baru **`listing_daily_stats`** (`property_id`, `day` DATE menurut WIB, `views`, `wa_clicks`; PK gabungan, indeks `day`, cascade, RLS deny-all; migrasi `20261219123852_listing_daily_stats`, sudah diterapkan ke database Supabase yang sama dengan produksi) yang ikut diisi oleh `/api/track/*` dengan aturan dedup yang sama. Statistik harian baru tercatat mulai 19 Des 2026 (tertulis di dasbor). **Perbaikan:** semua halaman admin mencatat error "unstable value `Date.now()` while prerendering" (library Supabase membaca jam saat Next melakukan prerender sesi); `getSessionState` kini memanggil `await io()` lebih dulu, log bersih. Teruji: unit test (148 lolos); build; di build produksi dengan admin + staff sementara, draf berumur 10 hari, lead berumur 2 hari, dan baris statistik di dalam/di luar jendela 30 hari: admin melihat semua kartu dan daftar, statistik 40 hari lalu tidak dihitung, staff tidak melihat statistik listing orang lain; `/api/track/view` dua kali dari pengunjung sama + klik WA → baris hari ini views 1, wa_clicks 1; tanpa sesi → login; tangkapan layar 1280 px dan 500 px. Data uji, penghitung, dan akun sementara dibersihkan.
- M5.4 (19 Des 2026): **SEO (10.2)** dengan helper murni `src/lib/seo.ts` (+ unit test). `metadataBase` dari `NEXT_PUBLIC_SITE_URL`; setiap halaman publik punya judul unik (`{Judul} | {Brand}`, beranda memakai judul brand sendiri), deskripsi, canonical, Open Graph (`id_ID`) dan Twitter card; detail memakai foto sampul (`summary_large_image`) dan deskripsi "jenis + lokasi + harga + awal deskripsi". **Halaman pencarian dengan query string apa pun** (filter, urutan, halaman) diberi `noindex, follow` dan canonical ke path dasar. **`/sitemap.xml`** (cache bertag listings, 1 jam): halaman statis, `/dijual` `/disewa`, setiap jenis aktif per mode, kombinasi jenis × kota yang punya listing, dan semua listing tayang/negosiasi dengan `lastModified`; tanpa URL berfilter. **`/robots.txt`**: izinkan semua kecuali `/admin` dan `/api/`, tautan sitemap. **JSON-LD** di detail: `RealEstateListing` + `Offer` (harga IDR, `UnitPriceSpecification` per bulan/tahun/hari untuk sewa, ketersediaan InStock/SoldOut, penjual = agensi) dan `BreadcrumbList`; lokasi hanya kecamatan/kota/provinsi, **tanpa koordinat** (privasi lokasi M3.3), `<` di-escape agar teks tidak bisa menutup tag script. **Halaman statis (FR-07):** `/tentang`, `/kontak` (WA, telepon, email, jam kerja, alamat + tautan Google Maps, media sosial; semuanya dari Pengaturan dan disembunyikan bila kosong; peta berupa tautan karena koordinat kantor tidak disimpan dan peta tertanam memperlambat halaman), `/kebijakan-privasi` (menjelaskan data yang benar-benar dikumpulkan form, hash IP, penyimpanan sementara browser, cookie hanya untuk login tim, GA bila diaktifkan; hak sesuai UU PDP No. 27/2022), `/syarat-ketentuan`. Tentang, privasi, dan S&K diberi catatan **"Draf awal, perlu ditinjau konsultan hukum"**; isi tidak menyebut fakta bisnis yang belum diberikan (tahun berdiri, biaya/komisi). **Halaman error (FR-08):** `app/not-found.tsx` (404 dengan header/footer, kotak cari ke `/dijual?q=`, tautan beranda/dijual/disewa; juga dipakai untuk 404 asli dari Proxy), `(public)/error.tsx` (500 dengan tombol Coba lagi, header/footer tetap), `global-error.tsx` (bila root layout gagal). Nomor telepon tampil berformat `+62 821-4363-2347` (`formatPhoneDisplay`). Teruji: unit test (154 lolos); build; di build produksi: robots.txt benar, sitemap 31 URL (11 listing) tanpa `/admin` atau query, setiap halaman publik tepat satu `h1` dan canonical, `/dijual?q=rumah` noindex dengan canonical `/dijual`, halaman tak dikenal/listing tak dikenal/jenis tak dikenal status **404** + noindex, detail punya OG/Twitter dengan foto sampul dan JSON-LD valid tanpa kata kunci internal; tangkapan layar 360 px (404, kontak, privasi). **Sitemap belum dikirim ke Google Search Console** (dijadwalkan di M6.4).
- M5.5 (19 Des 2026): **Polesan berdasarkan audit Lighthouse** (mobile, build produksi) di beranda, pencarian, detail, titip, kontak, dan 8 halaman admin (dasbor, daftar/edit/baru properti, leads, pengaturan, komisi, login). **Aksesibilitas:** tombol WhatsApp (6 tempat) diganti hijau gelap `#075E54` (kontras 7,7:1, sebelumnya 4,1:1 gagal WCAG AA); `--muted-foreground` digelapkan sedikit (≥ 4,5:1 di latar abu); teks tab tidak aktif `text-foreground/70`; input file logo diberi label; hasil pencarian diberi `h2` tersembunyi agar urutan heading benar; tautan "Langsung ke konten" juga di panel admin; CSS `prefers-reduced-motion` mematikan animasi/transisi bagi yang memintanya. **Hasil: skor aksesibilitas 100 di semua halaman yang diaudit** (sebelumnya 95–98 di beberapa halaman). **Gambar:** format AVIF lalu WebP dan cache 30 hari untuk hasil optimasi (path foto berisi UUID, tidak berubah); foto kartu pertama di pencarian dimuat lebih awal (`preload`) karena menjadi elemen LCP (sebelumnya `lazy`). Performa mobile lokal 65–80 (LCP ~3 detik di simulasi 4G lambat, sebagian besar waktu render JS React); ukur ulang di produksi pada M6.2. **Skeleton/empty state** sudah ada di semua halaman (Suspense + skeleton, pesan "Belum ada…" dengan tautan), jadi tidak diubah. **Analitik:** GA4 opsional sudah tersedia sejak M5.2 (ID diisi di Pengaturan). **Notifikasi email lead baru (opsional) belum dibuat:** butuh layanan pengirim email (mis. Resend) dan alamat penerima; dicatat di bagian 16 untuk diputuskan pemilik. Catatan: metadata halaman pencarian/detail di-*stream* ke `<body>` untuk browser (perilaku Next.js, dibaca benar oleh Googlebot); bot pratinjau WhatsApp/Facebook/Twitter tetap menerima OG di `<head>` (teruji). Teruji: lint, 154 unit test, build; Lighthouse ulang setelah perbaikan.
- M6.1 (19 Des 2026): **Unit test** (Vitest, 154 tes di 25 file) sudah mencakup format harga/telepon, semua validator Zod (listing, data internal, foto, inquiry, titipan, komisi, pengaturan, staff), filter dan routing pencarian, aturan publikasi, privasi lokasi, slug, SEO; tidak perlu ditambah. **Playwright smoke test** (`npm run build && npm run test:e2e`, Chromium, `tests/e2e/`, berurutan sesuai nama file): (1) beranda → `/dijual` → detail di **viewport ponsel** (satu h1 terlihat, tautan WA `wa.me/62…`, JSON-LD `RealEstateListing` + `BreadcrumbList`), 404 dengan kotak cari; (2) kirim inquiry dari detail (validasi kosong lalu sukses); (3) admin: halaman admin tanpa sesi dialihkan ke login, password salah ditolak, login, lead dari langkah 2 terlihat di `/admin/leads`, buat listing draf (info dasar + lokasi provinsi/kota/kecamatan) lalu tampil di daftar; (4) **tes kebocoran data internal (9.2)**: semua URL di sitemap diambil sebagai HTML **dan** payload RSC (navigasi sisi klien); halaman detail tidak boleh memuat kata kunci `min_price`/`minPrice`/`commission`/`owner`/`internal`, dan tidak ada halaman publik (termasuk pencarian berurutan dan sitemap) yang memuat **nilai sebenarnya** dari nama/telepon/email/catatan pemilik, alamat lengkap, catatan internal, harga minimum, nama/path dokumen listing mana pun (diambil dari DB saat setup; tes memastikan nilai itu benar-benar diperiksa). Kata `owner` di `/titip-properti` adalah nama komponen form titip dan wajar, jadi pemeriksaan kata kunci hanya di halaman detail. **Database dev dan produksi sama**, maka: admin sementara dibuat di global setup; semua data uji bertanda `[E2E]`; permintaan memakai IP dokumentasi tetap `203.0.113.77` sehingga baris rate-limit-nya bisa dihapus; pelacakan view/klik WA diblokir di browser (dan UA headless memang diabaikan penghitung); global teardown menghapus inquiry/listing `[E2E]`, baris rate-limit, dan akun sementara (teruji: tidak ada sisa). Helper tes memakai SQL langsung lewat `pg` karena Prisma client hasil generate berformat ESM sementara Playwright memuat tes sebagai CommonJS. Hasil: **10/10 lolos** (~35 detik), lint, unit test, dan build lolos.
- M6.2 (20 Des 2026): **Audit keamanan bagian 9.** Lolos tanpa perubahan: (a) **RLS aktif di 14 tabel tanpa policy** sehingga kunci anon (publik) dan pengguna Supabase mana pun tidak bisa membaca/menulis apa pun, diuji langsung lewat REST dengan kunci anon (semua tabel `[]`, daftar bucket dan isi `owner-documents` kosong); bucket `owner-documents` privat (PDF/JPG/PNG/WebP, maks. 10 MB), `property-images` publik (WebP/JPEG/PNG, maks. 5 MB; path berisi UUID); (b) setiap server action dan route admin memeriksa sesi + peran dan memvalidasi input dengan Zod; form publik (inquiry, titip), login, dan atur-password memakai rate limit; (c) `next` login hanya menerima path `/admin…` (tidak bisa *open redirect*); (d) satu-satunya `dangerouslySetInnerHTML` adalah JSON-LD yang di-escape; deskripsi dirender sebagai teks; (e) cookie sesi `httpOnly`, `secure` (produksi), `sameSite=lax`; route handler POST tidak bisa dipicu lintas situs karena cookie lax, server action dicek Origin oleh Next; (f) unggahan dicek dari isi byte + ukuran di server, nama acak; dokumen pemilik lewat signed URL berumur pendek; hash IP (bukan IP mentah); checkbox persetujuan dengan waktu persetujuan. **Diperbaiki:** (1) **header keamanan belum ada** → `Content-Security-Policy` (default `self`; skrip `self` + `unsafe-inline` + Google Tag Manager; gambar dari Supabase/OSM/GA; koneksi ke Supabase (unggah dokumen) dan GA; `object-src none`, `base-uri`/`form-action self`, `frame-ancestors none`, `upgrade-insecure-requests`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (atur-password tetap `no-referrer`), `X-Frame-Options: DENY`, `Permissions-Policy` (kamera/mikrofon/lokasi/pembayaran/usb mati), `X-Powered-By` dihapus. `unsafe-inline` dipertahankan karena Next.js mengirim payload RSC sebagai skrip inline dan nonce memaksa setiap halaman dirender per permintaan (kehilangan shell statis/cache); (2) **log error bisa memuat data pribadi** (error validasi Prisma mengutip argumen query: nama, telepon, pesan) → `src/lib/log.ts` hanya mencatat jenis error, kode, dan baris pertama pesan dengan deret angka disamarkan (+ unit test), dipakai di inquiry, titip, dan tracking; (3) **logout CSRF**: `GET /admin/keluar` dari situs lain (tautan/gambar) kini menampilkan tombol konfirmasi POST alih-alih langsung keluar (redirect tidak dipakai karena bisa berputar bagi akun nonaktif); (4) **`npm audit`: 3 high** (ReDoS di `effect` ≤ 3.22.0, dependensi Prisma CLI, tidak berjalan di website) → `overrides` ke `effect@^3.22.6` (saran `audit fix --force` menurunkan Prisma ke v6, ditolak); sekarang **0 kerentanan**. **Tes E2E baru** `05-security.spec.ts`: header terkirim, **tidak ada pelanggaran CSP** di halaman publik (termasuk peta di detail) dan admin (form listing, tab lokasi + peta, tab foto), logout lintas situs minta konfirmasi; kontrol negatif membuktikan pelanggaran memang tertangkap. Semua 14 tes E2E lolos. **Lighthouse di produksi** (mobile): aksesibilitas 100 di semua halaman, best practices 96–100, SEO 92–100 (92 karena metadata halaman pencarian/detail di-*stream* ke `<body>`; Googlebot membaca DOM penuh dan Bingbot/bot pratinjau menerima `<head>` lengkap, jadi tidak berdampak), login 63 karena memang `noindex`. TTFB produksi ~20 ms. Skor performa 54–64 dengan TBT 2–8 detik **tidak bisa dijadikan acuan**: laptop pengujian dalam tekanan memori (Lighthouse mencatat `CacheLimitPrunedOnCriticalMemoryPressure`) dan angka ini jauh di atas hasil lokal M5.5 (TBT 0,4–0,7 detik); ukur ulang dari perangkat lain atau PageSpeed Insights setelah domain final (M6.3). Lighthouse mencatat satu "issue CSP" tanpa detail yang tidak bisa direproduksi (Chromium tidak melaporkan pelanggaran, tidak ada resource terblokir). **Perlu tindakan pemilik:** pendaftaran akun publik Supabase masih aktif (`disable_signup=false`); akun seperti itu tidak bisa masuk panel (tidak punya profil staff) dan RLS memblokir data, tetapi sebaiknya dimatikan: Supabase Dashboard → Authentication → Sign In / Providers → matikan "Allow new users to sign up" (undangan staff dan reset password tetap jalan karena memakai API admin).
- M6.3 (20 Des 2026): **Persiapan produksi.** Proyek Supabase produksi terpisah tidak bisa dibuat (paket Free sudah memakai batas 2 proyek aktif); atas keputusan pemilik, **proyek `darsatara` (Singapura) menjadi database produksi** dan dipakai juga untuk pengembangan (tes E2E membuat data `[E2E]` sementara dan menghapusnya sendiri). Domain: tetap **https://propertimu.vercel.app** (HTTPS otomatis Vercel; domain sendiri belum dimiliki, PRD 16.8). Dilakukan: (a) `npm run db:seed -- --clean` menghapus 12 listing `[DUMMY]`, 36 foto, dan pemilik contoh; semua tabel data dan kedua bucket kosong, situs live diverifikasi tanpa dummy (sitemap 13 URL statis/kategori); (b) **Auth Supabase** diperbaiki lewat Management API: `site_url` dari `http://localhost:3000` ke situs live (sebelumnya tautan undangan/reset password akan membuka localhost), *redirect allow list* = situs live + localhost:3000/3100, **pendaftaran publik ditutup** (`disable_signup`; undangan dan reset lewat admin API tetap jalan); (c) `db:seed-admin` mendukung **mode undangan**: tanpa `SEED_ADMIN_PASSWORD` script mengirim email undangan ke `SEED_ADMIN_EMAIL` yang membuka `SEED_SITE_URL` + `/admin/atur-password`; **admin asli diundang** (email akun pemilik) dan akun admin uji coba dihapus. Env Vercel produksi tidak berubah (proyek Supabase sama, `NEXT_PUBLIC_SITE_URL` sudah benar). Catatan: email bawaan Supabase dibatasi ±2 email/jam dan hanya untuk alamat anggota tim proyek; untuk mengundang staff lain perlu SMTP sendiri (terkait PRD 16.12). Belum: teks kebijakan privasi/syarat dari pemilik (checklist 14), uji di Safari iOS/Chrome Android asli.
- M6.4 (20 Des 2026): **`docs/PANDUAN-ADMIN.md`** (bahasa Indonesia, 11 bagian: masuk/atur password, dasbor, tambah listing per tab, status, leads, titipan, komisi, staff, pengaturan, Search Console, tanya-jawab) dengan **17 tangkapan layar** di `docs/panduan/`. Gambar dibuat otomatis oleh `npm run build && npm run docs:screenshots` (`playwright.docs.config.ts`, `tests/docs/panduan.spec.ts`): admin sementara + listing/lead contoh yang tidak ditayangkan dan dihapus sendiri; semua alamat email di halaman diganti `@contoh.id` sebelum difoto (daftar staff memuat email asli). **Perbaikan bug** yang ditemukan saat membuat gambar: tab Publikasi masih menampilkan "Minimal 1 foto" belum terpenuhi setelah foto diunggah (data tab dari server tidak diperbarui); tab Foto kini memanggil `router.refresh()` setelah unggah/ubah foto (isian form yang belum disimpan tidak hilang). `global-teardown` E2E kini juga menghapus file foto `[E2E]` dari Storage. **Bug kedua:** membuat kontrakan/kos tanpa mengisi **Deposit** ditolak dengan pesan mentah "Invalid input: expected string, received undefined" (input Rupiah yang tidak disentuh bernilai `undefined`); skema form kini menganggapnya kosong (+ unit test regresi, 159 tes). **E2E setelah dummy dihapus:** database lokal = produksi, jadi tes tidak lagi bergantung pada data `[DUMMY]`. Proyek Playwright `setup` (`00-fixture.spec.ts`) menerbitkan 2 listing `[E2E]` (rumah dijual, kontrakan disewa) lewat UI admin (foto, lokasi, Tayangkan) plus pemilik/data internal rahasia, lalu mengumpulkan nilai rahasia untuk uji kebocoran; spec lain bergantung padanya. Agar listing uji tidak pernah tampil di situs live selama tes berjalan, semua query publik (daftar, detail, sitemap, Proxy, inquiry, statistik) menyaring judul berawalan `[E2E]` lewat `hideTestFixtures()` (`src/lib/test-fixtures.ts`) kecuali server berjalan dengan `E2E_FIXTURES=1` (hanya diset oleh webServer Playwright). 15/15 E2E lolos; sesudahnya semua tabel data, bucket, dan akun uji kembali kosong. **Search Console:** meta verifikasi Google lewat env `GOOGLE_SITE_VERIFICATION` (token atau seluruh tag `<meta>`, divalidasi `googleSiteVerification` + unit test, 157 tes); beranda statis sehingga meta ada di `<head>`. **Pendaftaran properti Search Console dan pengiriman sitemap harus dilakukan pemilik dengan akun Google-nya** (langkah di panduan bagian 10); belum dilakukan.
- Deploy (19 Des 2026, di luar urutan roadmap atas permintaan pemilik): kode di GitHub `estetikrumah49-cyber/propertimu` (private, branch `main`), terhubung ke Vercel proyek `propertimu` → setiap push ke `main` otomatis deploy ke https://propertimu.vercel.app. Situs Vercel memakai **Supabase yang sama dengan pengembangan** (berisi data `[DUMMY]`); proyek Supabase produksi terpisah tetap di M6.3. Integrasi Vercel "supabase-aureolin-dog" dan "prisma-postgres-cobalt-island" ikut terpasang tetapi **tidak dipakai** aplikasi. `IP_HASH_SALT` di Vercel dibuat acak terpisah dari lokal. Paket Hobby Vercel tidak untuk komersial → perlu Pro sebelum peluncuran.
- ~~Catatan untuk M3.3: soft-404 detail~~ → diputuskan di M3.3: cek `short_id` di Proxy (lihat di bawah).
- M3.3 (19 Des 2026): halaman detail `/dijual|/disewa/{jenis}/{kota}/{slug}`. **Routing:** Proxy (`src/proxy.ts`) mengambil `short_id` dari akhir slug dan melakukan satu query ber-indeks (`src/lib/services/listing-lookup.ts`, hanya kolom rute); listing tak dikenal/tidak publik/jenis nonaktif → **404 asli**, slug/jenis/kota/mode yang berbeda dari kanonik → **301** ke URL kanonik (query string dipertahankan). Halaman tetap memeriksa ulang (lapis kedua). Data dari `getPublicPropertyDetail` (`"use cache"`, tag `listings` + `listing:{id}`, `select` kolom publik saja; status published/negotiating/sold/rented). Isi: breadcrumb, galeri (geser/scroll-snap di HP, thumbnail + tombol panah di layar lebar, lightbox `<dialog>` dengan Esc/panah keyboard), kartu ringkasan (badge, harga ringkas + lengkap, "bisa nego", lokasi, chip spesifikasi, salin tautan, bagikan via WhatsApp, kode listing, tanggal tayang) yang di HP tampil tepat di bawah galeri, spesifikasi umum + atribut per jenis dari registry (`src/lib/property-specs.ts`; tambah opsi `noGrouping` untuk tahun), deskripsi teks polos, fasilitas, lokasi + peta Leaflet/OSM (dimuat malas). **Privasi lokasi:** bila `show_exact_location = false`, koordinat persis **tidak dikirim** ke browser; pusat lingkaran ±500 m digeser tetap per listing sejauh 100–250 m (`src/lib/location-privacy.ts`, + unit test) sehingga titik asli tetap di dalam lingkaran. Listing terkait (jenis, mode, kota sama, maks. 4). Sold/rented: banner + tombol "Lihat properti serupa", tidak muncul di listing terkait/pencarian. CTA WhatsApp/Telepon, sticky mobile, `view_count` → M3.4; form inquiry → M4.1. Teruji: unit test (113 lolos); build produksi; curl (detail 200, slug lama/mode/kota salah → 301 kanonik, short_id tak ada/slug rusak/draf → 404, sold → banner); HTML detail tanpa `min_price`/owner/komisi/nomor pemilik/koordinat persis; tangkapan layar 360 px dan 1280 px. Lightbox dan geser belum diuji dengan sentuhan nyata.

---

## 16. Pertanyaan Terbuka untuk Pemilik Proyek

Claude Code **menanyakan ini di awal M0** dan mencatat jawabannya di bagian ini. Sebelum dijawab, pakai placeholder.

1. Nama brand, logo, dan warna utama?
   - **Jawaban (18 Des 2026): nama brand = Darsatara** (Sanskerta: *darśa* "pandangan" + *tārā* "bintang"). Simpan di `site_settings` (kunci `brand_name`), jangan di-hardcode. Logo dan warna utama: belum ada, tetap pakai placeholder.
2. Jenis properti apa yang aktif saat peluncuran? (default: rumah, kavling, kontrakan, kos)
3. Area cakupan awal (kota/kecamatan apa saja)?
4. Nomor WhatsApp utama, telepon, email, alamat kantor, dan jam kerja?
5. Berapa staff yang akan memakai panel admin, dan apakah tiap staff punya nomor WhatsApp sendiri?
6. Persentase komisi standar (jual dan sewa)?
7. Apakah alamat lengkap boleh tampil di publik, atau hanya area (default: hanya area)?
8. Domain yang akan dipakai dan apakah sudah dimiliki?
9. Preferensi hosting dan anggaran bulanan?
10. Apakah sudah ada teks Kebijakan Privasi dan Syarat & Ketentuan?
11. Apakah ada contoh data listing nyata (3–5 properti) untuk menggantikan data dummy?
12. (M5.5) Perlu notifikasi email saat ada lead/titipan baru? Jika ya: layanan pengirim (mis. Resend, gratis s.d. 3.000 email/bulan, perlu domain terverifikasi) dan alamat email penerima.

---


## 17. Backlog Fase 2 & 3 (JANGAN dibangun sekarang, tetapi jangan dihalangi oleh desain)

**Fase 2: Penguatan**
- Favorit dan bandingkan properti (tanpa akun, via penyimpanan lokal), simulasi KPR, kalkulator biaya notaris dan BPHTB
- Notifikasi email/WhatsApp otomatis untuk properti baru sesuai kriteria
- Artikel/blog untuk SEO, watermark foto, jadwal survei dengan kalender
- Laporan lebih lengkap (konversi lead → deal, kinerja per staff)

**Fase 3: Ekspansi**
- Peran `mitra_agen` dengan dashboard unggah listing sendiri (moderasi admin)
- Booking dan pembayaran online untuk villa/kos/kontrakan (Midtrans/Xendit), kalender ketersediaan
- Chat internal, review dan rating, virtual tour, multi-bahasa (ID/EN)
- Paket listing premium bila berkembang menjadi marketplace

**Implikasi desain sekarang:** gunakan `UserRole` sebagai enum yang mudah ditambah, `created_by` di setiap listing, dan layer `services` yang terpisah dari UI.

---
- (Ide, 19 Des 2026) Pembersihan berkala baris `rate_limits` yang jendelanya sudah lewat (mis. cron harian), karena pelacakan view/klik WA menambah satu baris per pengunjung per listing.

## Lampiran A — Isi `CLAUDE.md` yang disarankan (tempel di root proyek, jaga tetap pendek)

```markdown
# Proyek: Website Agensi Properti

Sumber kebenaran: docs/PRD.md. Baca bagian 0 dahulu.

## Perintah
- npm run dev | lint | build | test

## Aturan inti
- Kerjakan satu task (mis. M2.3) per sesi, sesuai urutan di PRD bagian 13.
- Akhiri task: lint + build lolos, commit, centang progress di PRD bagian 15, beri ringkasan.
- Jangan tambah fitur di luar scope PRD bagian 2. Ide baru: catat di bagian 17.
- TypeScript strict. Validasi Zod di server. Akses DB hanya di server.
- Data pemilik/internal TIDAK boleh bocor ke publik (PRD 9.2).
- Jangan commit rahasia. Jangan ganti tech stack tanpa izin.
- UI berbahasa Indonesia; kode, variabel, dan komentar berbahasa Inggris.
- Jika data bisnis belum ada (nama brand, nomor WA, dll.), tanyakan atau pakai placeholder, jangan mengarang.
```

## Lampiran B — Prompt pembuka sesi (tempel ke Claude Code)

**Sesi pertama:**
```
Baca docs/PRD.md bagian 0, 1, 2, 8, dan 13. Lalu kerjakan M0.1.
Mulai dengan rencana singkat dan tanyakan pertanyaan terbuka di bagian 16 yang
dibutuhkan untuk M0. Setelah selesai, ikuti aturan penutup task di bagian 0.1.
```

**Sesi berikutnya (ganti kode task):**
```
Lanjutkan proyek. Cek bagian 15 (progress) di docs/PRD.md untuk melihat posisi terakhir,
lalu kerjakan task M2.3 sesuai bagian 5 dan 13. Buat rencana singkat dulu.
```

**Jika sesi terputus di tengah task:**
```
Cek git status dan git log, bandingkan dengan progress tracker di docs/PRD.md,
lalu ringkas apa yang sudah dan belum selesai pada task yang terputus. Lanjutkan dari situ.
```
