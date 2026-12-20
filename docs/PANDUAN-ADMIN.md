# Panduan Panel Admin Darsatara

Panduan ini untuk admin dan staff yang mengelola situs **https://propertimu.vercel.app**.
Panel admin dibuka di **https://propertimu.vercel.app/admin**, bisa dari laptop maupun HP.

> Gambar di panduan ini memakai data contoh ("Rumah Contoh", "Budi (contoh)",
> email `@contoh.id`). Tampilan di HP sama isinya, hanya menunya ada di balik tombol menu ☰.

**Daftar isi**

1. [Masuk ke panel](#1-masuk-ke-panel)
2. [Dasbor](#2-dasbor)
3. [Menambah listing](#3-menambah-listing)
4. [Mengubah status listing (tayang, negosiasi, terjual)](#4-mengubah-status-listing)
5. [Mengelola leads (calon pembeli/penyewa)](#5-mengelola-leads)
6. [Titipan properti dari pemilik](#6-titipan-properti-dari-pemilik)
7. [Mencatat komisi](#7-mencatat-komisi) *(khusus admin)*
8. [Mengelola staff](#8-mengelola-staff) *(khusus admin)*
9. [Pengaturan situs](#9-pengaturan-situs) *(khusus admin)*
10. [Mendaftarkan situs ke Google Search Console](#10-google-search-console) *(sekali saja)*
11. [Pertanyaan yang sering muncul](#11-pertanyaan-yang-sering-muncul)

**Admin dan staff, apa bedanya?**

| Bisa melakukan | Admin | Staff |
|---|---|---|
| Menambah dan mengubah listing | Semua listing | Listing buatannya dan yang ditugaskan kepadanya |
| Melihat data pemilik (Data Internal) | Ya | Pada listing yang bisa dibukanya |
| Leads | Semua | Miliknya dan yang belum ditugaskan |
| Titipan | Ya | Ya |
| Komisi, staff, pengaturan situs | Ya | Tidak |
| Menghapus listing | Ya | Tidak (hanya mengarsipkan) |

---

## 1. Masuk ke panel

**Pertama kali (akun baru)**

1. Admin menambahkan Anda di menu **Staff**, lalu Anda menerima email undangan dari Supabase.
   Cek juga folder **Spam/Promosi**.
2. Klik tautan di email. **Tautan hanya berlaku 1 jam dan hanya bisa dipakai sekali.**
3. Halaman **Atur password** terbuka. Ketik password baru (minimal 8 karakter) dua kali,
   lalu simpan. Anda langsung masuk ke panel.

Tautan sudah kedaluwarsa? Minta admin menekan **Kirim email atur password** di menu Staff.

**Hari-hari berikutnya**

Buka `/admin`, isi email dan password, lalu tekan **Masuk**.

![Halaman masuk](panduan/01-login.png)

Untuk keluar, tekan **Keluar** di kanan atas.

---

## 2. Dasbor

Halaman pertama setelah masuk. Isinya ringkasan pekerjaan hari ini:

- **Lead baru** dan **Titipan baru**: pesan masuk yang belum diproses.
- **Lead > 24 jam belum dihubungi**: segera hubungi, calon pembeli cepat beralih.
- **Draf > 7 hari tidak diubah**: listing yang terlupa.
- **Semua listing per status**: jumlah listing tayang, negosiasi, draf, terjual, tersewa.
- **Perlu tindakan** dan **Paling banyak dilihat (30 hari terakhir)**.

Klik kartu mana pun untuk membuka daftarnya. Angka di samping menu **Leads** dan
**Titipan** adalah jumlah yang masih berstatus Baru.

![Dasbor](panduan/02-dasbor.png)

---

## 3. Menambah listing

Listing selalu disimpan dulu sebagai **draf**, jadi belum terlihat di situs. Setelah
lengkap, baru **ditayangkan**.

### Langkah 1: Info Dasar

1. Buka menu **Properti**, lalu tekan **+ Tambah listing**.
2. Isi **Judul listing** yang jelas, misalnya "Rumah 2 Lantai Dekat Stasiun Depok Baru".
3. Pilih **Jenis properti**, **Dijual atau disewa**, dan **Periode harga** (sewa: bulanan/tahunan).
4. Ketik **Harga** tanpa titik. Titik ribuan muncul sendiri, dan di bawahnya terlihat cara harga tampil
   di situs (misalnya "Rp 1,25 Miliar"). Centang **Harga bisa dinegosiasikan** bila perlu.
5. Tulis **Deskripsi** untuk calon pembeli.

![Tab Info Dasar](panduan/03-listing-info.png)

### Langkah 2: Lokasi

1. Buka tab **Lokasi**. Pilih **Provinsi**, lalu **Kota/kabupaten**, lalu **Kecamatan**.
2. **Alamat area** tampil di publik: tulis nama jalan atau kawasan saja,
   **jangan tulis nomor rumah**.
3. Taruh **titik lokasi di peta**: klik peta, lalu geser pin ke lokasi yang tepat.
   Cara lain: salin koordinat dari Google Maps (klik kanan di lokasi → klik angka koordinat),
   lalu tempel ke kolom Lintang/Bujur.
4. Biarkan **Tampilkan titik lokasi persis** tidak dicentang (disarankan). Pengunjung hanya
   melihat lingkaran area ±500 m, sehingga alamat persis pemilik tetap aman.

![Tab Lokasi](panduan/04-listing-lokasi.png)

### Langkah 3: Spesifikasi

Isi luas tanah/bangunan, kamar, sertifikat, dan lainnya. Kolom yang muncul menyesuaikan
jenis properti (kos punya kolom berbeda dengan kavling). Semua boleh dikosongkan, tetapi
makin lengkap makin dipercaya calon pembeli.

![Tab Spesifikasi](panduan/05-listing-spesifikasi.png)

Tekan **Simpan draf** di bawah layar. Setelah tersimpan, tab Foto, Data Internal, dan
Publikasi bisa dibuka.

### Langkah 4: Foto

1. Buka tab **Foto**, tekan **Pilih foto** (atau seret foto ke kotak). Bisa beberapa
   sekaligus, maksimal 20 foto per listing.
2. Format **JPG, PNG, atau WebP**. Foto dikecilkan otomatis sebelum diunggah, jadi aman
   memakai foto langsung dari HP.
   Foto iPhone format HEIC belum didukung: ubah ke JPG dulu, atau di iPhone pilih
   Pengaturan → Kamera → Format → **Paling Kompatibel**.
3. Foto pertama otomatis menjadi **Sampul** (tampil di kartu pencarian). Ubah urutan dengan
   menyeret foto atau memakai tombol panah.
4. Isi keterangan singkat tiap foto (misalnya "Ruang tamu"). Ini membantu Google dan
   pengunjung tunanetra.

![Tab Foto](panduan/06-listing-foto.png)

### Langkah 5: Data Internal (rahasia)

Semua isi tab ini **tidak pernah tampil di situs**. Tiap bagian punya tombol simpannya sendiri.

- **Pemilik**: cari pemilik yang sudah ada (nama/nomor telepon) atau tekan
  **Buat pemilik baru**.
- **Detail kesepakatan**: alamat lengkap, harga minimal, komisi (%), jenis perjanjian,
  tanggal mulai/berakhir, catatan. Persen komisi di sini akan terisi otomatis saat
  mencatat komisi nanti.
- **Dokumen**: sertifikat, PBB, PBG/IMB, KTP (PDF atau foto, maks. 10 MB).

![Tab Data Internal](panduan/07-listing-internal.png)

### Langkah 6: Publikasi (tayangkan)

1. Buka tab **Publikasi**. Lihat **Syarat tayang**. Semua harus tercentang hijau:
   judul, jenis, mode, harga, kota/kabupaten, minimal 1 foto, dan titik lokasi di peta.
2. Tekan **Tayangkan**. Listing langsung tampil di situs.

![Tab Publikasi](panduan/08-listing-publikasi.png)

Di tab ini juga ada:

- **Unggulan**: listing tampil di bagian unggulan beranda.
- **Terverifikasi** *(admin)*: lencana bahwa listing sudah dicek tim.
- **Hapus listing** *(admin)*: listing hilang dari situs dan panel (foto dan data tetap tersimpan di database).

Ada syarat merah? Lengkapi tab yang disebut, tekan **Simpan draf**, lalu buka lagi tab
Publikasi.

---

## 4. Mengubah status listing

Menu **Properti** menampilkan semua listing. Gunakan **Cari**, filter Status/Jenis/Mode/Staff,
dan **Urutkan**, lalu tekan **Terapkan**. Kolom **Dilihat** dan **Klik WA** menunjukkan
minat pengunjung.

![Daftar properti](panduan/09-daftar-properti.png)

Status bisa diubah langsung dari kolom **Status** di daftar, atau dari tab **Publikasi**:

| Status | Arti | Tampil di situs? |
|---|---|---|
| Draf | Masih disiapkan | Tidak |
| Tayang | Siap dipasarkan | Ya |
| Negosiasi | Ada calon serius, masih bisa ditanya | Ya, dengan label |
| Terjual / Tersewa | Sudah laku | Ya, dengan label, tanpa tombol kontak |
| Arsip | Disembunyikan (pemilik batal, dsb.) | Tidak |

Saat admin menandai **Terjual/Tersewa**, muncul pertanyaan **"Catat komisinya sekarang?"**.
Pilih ya untuk langsung ke form komisi, atau **Nanti saja**.

---

## 5. Mengelola leads

Lead adalah pengunjung yang mengirim form **"Tanya Properti Ini"** di halaman listing.
(Pengunjung yang langsung chat WhatsApp tidak tercatat di sini, karena chat-nya masuk ke WA Anda.)

1. Buka menu **Leads**. Gunakan filter status/properti/staff atau cari nama/nomor.
   Lead berstatus Baru lebih dari 24 jam diberi tanda merah.

   ![Daftar leads](panduan/10-daftar-leads.png)

2. Klik nama lead untuk membuka detailnya:
   - **Buka WhatsApp**: chat terbuka dengan pesan pembuka yang sudah menyebut nama lead
     dan judul properti. Tinggal kirim.
   - **Status**: ubah sesuai perkembangan, lalu tekan **Simpan**.
     Urutannya Baru → Dihubungi → Survei → Negosiasi → Deal, atau Batal.
   - **Ditugaskan ke** *(admin)*: pilih staff yang menangani. Staff bisa mengambil lead
     yang belum ditugaskan.
   - **Catatan aktivitas**: tulis setiap tindak lanjut ("sudah ditelepon, survei Sabtu"),
     lalu tekan **Simpan catatan**. Perubahan status dan penugasan tercatat otomatis.

   ![Detail lead](panduan/11-detail-lead.png)

---

## 6. Titipan properti dari pemilik

Pemilik yang mengisi form **Titip Properti** di situs masuk ke menu **Titipan**.

![Daftar titipan](panduan/12-daftar-titipan.png)

1. Buka titipan, hubungi pemilik dengan **Buka WhatsApp** atau **Telepon**.
2. Ubah status sesuai perkembangan: Baru → Dihubungi → Disurvei → Diterima atau Ditolak.
3. Setelah diterima, tekan **Jadikan listing draft**. Sistem membuat data pemilik dan draf
   listing sekaligus. Keterangan dari pemilik disimpan di **Data Internal → Catatan**
   (tidak langsung tayang), jadi tulis ulang deskripsinya dengan bahasa pemasaran.
4. Lengkapi listing mengikuti [Bagian 3](#3-menambah-listing), lalu tayangkan.

---

## 7. Mencatat komisi

*Khusus admin.* Menu **Komisi** menampilkan ringkasan **bulan ini**, **tahun ini**, dan
**belum dibayar**.

![Daftar komisi](panduan/13-daftar-komisi.png)

**Mencatat komisi baru**

1. Cara cepat: tandai listing **Terjual/Tersewa**, lalu pilih untuk mencatat komisi.
   Cara lain: menu **Komisi** → **Catat komisi**, lalu pilih propertinya.
2. Form terisi otomatis: **Harga deal** = harga listing, **Komisi (%)** dari Data Internal,
   tanggal hari ini, dan lead yang berstatus Deal (bila ada). Ubah bila berbeda.
3. **Nominal komisi** dihitung otomatis dari harga × persen (contoh: Rp 1,25 M × 2,5% =
   Rp 31.250.000). Boleh diubah manual, atau dikosongkan untuk kembali ke hitungan otomatis.
4. Pilih **Status**: Belum dibayar atau Dibayar, lalu tekan **Simpan komisi**.

![Form catat komisi](panduan/14-catat-komisi.png)

Komisi yang sudah dicatat bisa diubah (misalnya menjadi **Dibayar**) atau dihapus dengan
mengkliknya di daftar. Tombol **Ekspor CSV** mengunduh daftar (mengikuti filter) untuk dibuka
di Excel.

---

## 8. Mengelola staff

*Khusus admin.* Menu **Staff** menampilkan semua anggota tim dan statusnya
(Aktif / Belum masuk / Nonaktif).

![Daftar staff](panduan/15-daftar-staff.png)

**Menambah anggota**

1. Tekan **Tambah anggota**, isi nama, email, nomor WhatsApp (opsional), dan **Peran**
   (Staff atau Admin).
2. Tekan **Kirim undangan**. Anggota baru menerima email dan mengikuti [Bagian 1](#1-masuk-ke-panel).

![Tambah anggota](panduan/16-tambah-staff.png)

Nomor WhatsApp staff dipakai sebagai tombol kontak pada listing yang ditugaskan kepadanya.
Tanpa nomor, listing memakai nomor WhatsApp utama agensi.

**Lainnya** (klik nama anggota):

- **Kirim email atur password**: untuk anggota yang lupa password atau tautan undangannya
  kedaluwarsa.
- **Nonaktifkan akun**: untuk staff yang keluar. Ia langsung tidak bisa masuk, tetapi
  listing dan riwayatnya tetap ada. Bisa **Aktifkan kembali**.

> **Batas email:** layanan email bawaan saat ini hanya bisa mengirim sekitar 2 email per jam.
> Bila mengundang banyak staff sekaligus, beri jeda. Untuk pemakaian rutin sebaiknya dipasang
> layanan email sendiri (hubungi pengembang).

---

## 9. Pengaturan situs

*Khusus admin.* Menu **Pengaturan** mengatur hal yang tampil di seluruh situs. Perubahan
berlaku langsung setelah disimpan.

- **Logo**: PNG/JPG/WebP maks. 1 MB, sebaiknya latar transparan dan melebar. Tanpa logo,
  situs menampilkan nama brand.
- **Nama brand**.
- **Kontak agensi**: nomor WhatsApp utama, telepon, email, alamat kantor, jam kerja.
- **Media sosial**: Instagram, Facebook, TikTok, YouTube.
- **Beranda**: judul dan teks pembuka.
- **Jenis properti aktif**: jenis yang dimatikan hilang dari situs (listing-nya tidak dihapus).
- **Google Analytics** (opsional): ID berbentuk `G-XXXXXXX`.

![Pengaturan situs](panduan/17-pengaturan.png)

---

## 10. Google Search Console

Agar situs muncul di pencarian Google dan Anda bisa melihat kata kunci yang dipakai orang.
Dilakukan **sekali saja**, dengan akun Google pemilik.

**A. Daftarkan situs**

1. Buka **https://search.google.com/search-console** dan masuk dengan akun Google.
2. Tekan **Tambahkan properti**. Pilih kotak kanan **Awalan URL** (*URL prefix*), lalu
   ketik `https://propertimu.vercel.app`, kemudian **Lanjutkan**.
3. Pada pilihan verifikasi, buka **Tag HTML**. Salin seluruh baris yang diberikan,
   bentuknya `<meta name="google-site-verification" content="…" />`.
   **Jangan tutup jendela ini.**

**B. Pasang kode verifikasi** (pilih salah satu)

- Kirim baris tadi ke pengembang, **atau**
- Pasang sendiri: Vercel → proyek **propertimu** → **Settings → Environment Variables** →
  tambah nama `GOOGLE_SITE_VERIFICATION`, nilai = baris tadi, lingkungan **Production**.
  Lalu **Deployments** → deployment teratas → **⋯ → Redeploy**. Tunggu ±2 menit.

**C. Selesaikan**

1. Kembali ke jendela Search Console, tekan **Verifikasi**. Kode verifikasi harus tetap
   terpasang, jangan dihapus.
2. Buka menu **Sitemap**, ketik `sitemap.xml` di kolom **Tambahkan sitemap baru**, lalu
   tekan **Kirim**. Statusnya akan menjadi **Berhasil**.
3. Data pencarian mulai muncul dalam beberapa hari. Listing baru otomatis masuk sitemap
   saat ditayangkan; tidak perlu mengirim ulang.

Nanti kalau memakai domain sendiri (misalnya `darsatara.com`), ulangi bagian ini untuk
domain baru tersebut.

---

## 11. Pertanyaan yang sering muncul

**Lupa password?**
Tidak ada tombol "lupa password" di halaman masuk. Minta admin menekan
**Kirim email atur password** di menu Staff.

**Listing tidak muncul di situs?**
Pastikan statusnya **Tayang** atau **Negosiasi** (bukan Draf/Arsip) dan jenis propertinya aktif
di Pengaturan. Perubahan biasanya terlihat dalam hitungan detik; coba muat ulang halaman.

**Tombol Tayangkan menolak?**
Lihat daftar syarat di tab Publikasi. Yang berwarna merah belum lengkap.

**Apakah alamat lengkap dan nomor pemilik aman?**
Ya. Isi tab **Data Internal** dan harga minimal tidak pernah dikirim ke halaman publik.
Hal ini diperiksa dengan tes otomatis sebelum setiap rilis.

**Salah mengarsipkan listing?**
Buka listing → tab **Publikasi** → **Kembalikan ke draf**, lalu **Tayangkan** lagi.

**Akun saya dinonaktifkan / tidak bisa masuk?**
Hubungi admin.
