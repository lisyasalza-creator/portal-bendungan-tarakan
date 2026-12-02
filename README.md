# Portal Bendungan Tarakan

Portal web untuk menampilkan informasi bendungan di Kota Tarakan, menerima
laporan gangguan, dan membantu admin mengelola laporan serta data pemantauan.

## Identitas proyek

| Atribut | Keterangan |
| --- | --- |
| Nama proyek | Portal Bendungan Tarakan |
| Mata kuliah | Pemrograman Web |
| Kode mata kuliah | 26TJ453127 |
| Program studi | Teknik Komputer |
| Institusi | Universitas Borneo Tarakan |
| Lingkungan kelas | Laragon 5, PHP 8.4, MySQL |

Proyek menggunakan HTML5, CSS modular, JavaScript ES modules tanpa framework,
dan PHP dengan PDO. Antarmuka peta menggunakan Leaflet dan grafik menggunakan
Chart.js melalui CDN.

## Arsitektur folder

```text
pemweb-obe/
├── admin/                 Halaman dashboard dan pengelolaan admin
├── api/                   Endpoint JSON, helper, konfigurasi, dan CLI admin
│   └── admin/             Endpoint yang memerlukan sesi admin
├── cctv/
│   └── video-binalatung.mp4
├── css/                   Gaya halaman publik dan admin
├── database/              Skema, data contoh, migrasi, sinkronisasi CCTV
│   ├── migrations/
│   ├── schema.sql
│   ├── seed.sql
│   └── update_cctv.sql
├── docs/                  Dokumentasi endpoint API
├── images/                Logo dan gambar bendungan
├── js/
│   ├── admin/             Modul fitur admin
│   └── pages/             Modul halaman publik dan login
├── vendor/                Dependensi Composer (termasuk PHPMailer)
├── .env.example           Templat konfigurasi tanpa kredensial
├── index.html             Beranda
├── bendungan.html         Daftar bendungan
├── detail-bendungan.html  Detail, grafik, peta, dan CCTV yang tersedia
├── pengaduan.html         Informasi kanal pengaduan
├── lapor.html             Form laporan publik
├── login.html             Login admin
├── TEST_PLAN.md           Rencana uji dan status aktual
└── AI_USAGE_LOG.md        Log penggunaan AI untuk transparansi akademik
```

`api/kirim-email.php` adalah helper internal untuk notifikasi status laporan,
bukan endpoint publik. `api/buat_admin.php` adalah utilitas CLI dan tidak dapat
dijalankan melalui HTTP.

## Fitur

- **Publik:** melihat daftar dan detail bendungan, peta lokasi, ringkasan serta
  riwayat bulanan, dan CCTV jika tersedia serta diizinkan untuk publik.
- Rekaman demo Binalatung menggunakan `cctv/video-binalatung.mp4`; bendungan
  lain tetap menampilkan panel informasi saat rekaman belum tersedia.
- **Pelaporan:** mengirim laporan gangguan beserta lokasi dan informasi kontak
  opsional; sistem menghasilkan kode tiket. Tidak ada endpoint publik untuk
  membaca daftar atau detail laporan.
- **Admin:** melihat ringkasan statistik, mencari/memfilter/mengekspor laporan
  CSV, memperbarui status laporan, mengelola bendungan dan CCTV, mengelola data
  riwayat bulanan, serta memperbarui profil dan password.
- **Perlindungan:** session cookie `HttpOnly`, `SameSite=Lax` dan `Secure` saat
  HTTPS; token CSRF untuk operasi yang mengubah data; validasi sisi server;
  pembatasan laju login dan pengiriman laporan.

## Justifikasi desain role dan kontrol akses

Tabel `users` menyimpan nilai `role` (`admin` atau `user`), tetapi fitur login
yang tersedia saat ini hanya mengizinkan akun dengan role `admin`. Pengunjung
publik tidak perlu membuat akun untuk membaca data publik atau mengirim laporan.
Pembatasan ini menghindari pemberian akses tulis kepada pelapor anonim: laporan
publik hanya dapat dibuat, sedangkan membaca, mengubah status, atau menghapusnya
memerlukan sesi admin. Endpoint admin memeriksa role di server; setiap operasi
perubahan data juga memeriksa token CSRF. Nilai role di antarmuka saja tidak
dianggap sebagai kontrol akses.

Tabel utama basis data adalah `users`, `bendungan`, `riwayat_bendungan`,
`laporan`, `batas_kiriman`, dan `percobaan_login`. Dua tabel pembatasan laju
menyimpan hash IP, bukan alamat IP mentah.

## Persiapan lingkungan lokal

1. Pasang dan jalankan **Laragon 5** dengan Apache dan MySQL. Letakkan proyek di:

   ```text
   C:\laragon\www\pemweb-obe
   ```

2. Pilih PHP **8.4** di Laragon. Pastikan PHP CLI yang dipakai dari Terminal
   Laragon juga versi 8.4:

   ```powershell
   php -v
   ```

   Aktifkan ekstensi `pdo_mysql` untuk PDO/MySQL serta `mbstring` dan `openssl`.
   Mulai ulang Apache setelah mengubah `php.ini`.

3. Siapkan file konfigurasi lokal. Dari Terminal Laragon di folder proyek:

   ```powershell
   Copy-Item .env.example .env
   ```

   Edit `.env` dengan nilai MySQL lokal: `DB_HOST`, `DB_NAME`,
   `DB_USER`, dan `DB_PASSWORD`. `DB_NAME` yang dipakai skema adalah
   `portal_bendungan`. Ganti `APP_KEY` dengan secret acak yang panjang, misalnya
   hasil perintah:

   ```powershell
   php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
   ```

   `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, dan `MAIL_FROM_NAME`
   hanya diperlukan untuk mengirim email notifikasi status. Jangan commit `.env`,
   membagikan secret, atau mengganti `.env.example` dengan kredensial sungguhan.
   Untuk Gmail, gunakan App Password (dengan verifikasi dua langkah aktif), bukan
   kata sandi akun biasa. Port `587` memakai STARTTLS; port `465` memakai SMTPS.
   Jika PHP di Windows gagal memverifikasi sertifikat server, isi `MAIL_CA_FILE`
   dengan path file CA bundle yang tepercaya dan dapat dibaca PHP. Verifikasi
   sertifikat tetap aktif; jangan menonaktifkannya untuk mengatasi error TLS.

4. Pasang dependensi PHP dari folder proyek jika folder `vendor/` belum tersedia:

   ```powershell
   composer install
   ```

5. Buat basis data dan tabel dengan mengimpor
   [`database/schema.sql`](database/schema.sql) melalui phpMyAdmin Laragon.
   Skema membuat database `portal_bendungan`. Pada instalasi baru, opsional
   impor [`database/seed.sql`](database/seed.sql) satu kali untuk data demo.
   Data seed bendungan, CCTV, dan riwayat merupakan **data contoh**, bukan
   pengukuran resmi; ganti sebelum penggunaan operasional.

   Untuk menyelaraskan database yang sudah aktif tanpa mengimpor ulang seed,
   cadangkan database lalu jalankan
   [`database/update_cctv.sql`](database/update_cctv.sql) melalui MySQL
   Workbench atau phpMyAdmin. Skrip hanya memperbarui konfigurasi CCTV untuk
   bendungan ID 1–4.

   Untuk database lama, periksa kolom yang tersedia sebelum menjalankan migrasi
   di `database/migrations/`. Jalankan migrasi yang memang belum diterapkan
   hanya satu kali. Jangan jalankan `ALTER TABLE` migrasi pada skema baru yang
   sudah memiliki kolom tersebut.

6. Buat akun admin melalui Terminal Laragon. Ganti alamat email dengan email
   admin yang dikehendaki; skrip meminta password melalui terminal:

   ```powershell
   php api/buat_admin.php admin@example.com
   ```

   Skrip dapat membuat akun atau mereset password untuk email yang sama. Pilih
   password kuat dan jangan menyimpan password dalam repositori.

7. Pastikan Apache dan MySQL berjalan, lalu buka:

  ## Deployment
    - **URL Aplikasi (Live):** `https://portal-bendungan-tarakan.infinityfreeapp.com`
    - **Mode Fallback Lokal:** `http://localhost/pemweb-obe/` (Laragon 5 + PHP 8.4 + MySQL)
   Halaman login admin tersedia di
   [`login.html`](login.html). Setelah login, fitur admin tersedia melalui menu.
   Peta dan grafik memerlukan koneksi internet untuk memuat ubin OpenStreetMap,
   Leaflet, dan Chart.js dari CDN.

## Dokumentasi dan pengujian

- [Checklist Definition of Done](docs/DEFINITION_OF_DONE.md)
- [Catatan Peer Review](docs/PEER_REVIEW.md)
- [Entity Relationship Diagram (ERD)](docs/erd.md)
- [Dokumentasi API](docs/api.md)
- [Panduan Pengguna (User Guide)](docs/user-guide.md)
- [Checklist Keamanan (Security Checklist)](docs/security-checklist.md)
- [Laporan Hasil Pengujian (Test Report)](docs/test-report.md)
- [Rencana Pengujian (Test Plan)](TEST_PLAN.md)
- [Log Penggunaan AI](AI_USAGE_LOG.md)

## Kontributor
- **Alisya Salza Nabilla** (NPM 2440304011) — Program Studi Teknik Komputer, Fakultas Teknik, Universitas Borneo Tarakan

## Lisensi & Sumber Aset
- **Lisensi:** Digunakan untuk keperluan akademik Mata Kuliah Pemrograman Web (`26TJ43127`), Universitas Borneo Tarakan. Dependensi PHPMailer berada di bawah lisensi LGPL-2.1.
- **Sumber Aset:** Foto dokumentasi fasilitas IPA/bendungan (`images/`) dan rekaman demo pemantauan (`cctv/video-binalatung.mp4`) merupakan aset dokumentasi proyek; peta menggunakan ubin OpenStreetMap melalui Leaflet CDN, dan grafik menggunakan Chart.js CDN.

Jalankan pengujian melalui Laragon lokal dengan database demo yang disiapkan.
Hindari pengujian operasi CRUD terhadap data operasional.
