# Definition of Done (DoD) — Portal Bendungan Tarakan

Dokumen ini menetapkan standar kriteria selesai (*Definition of Done*) sebelum rilis `v1.0.0-rc1` proyek **Portal Bendungan Tarakan** (`pemweb-obe`).

## 1. Fungsionalitas Aplikasi
- [x] Halaman publik (`index.html`, `bendungan.html`, `detail-bendungan.html`) menampilkan daftar bendungan, detail, peta interaktif Leaflet, grafik riwayat Chart.js, dan pemutar CCTV demo Binalatung.
- [x] Form pelaporan gangguan warga (`lapor.html`) memvalidasi input, menyimpan laporan ke database, dan menghasilkan kode tiket unik.
- [x] Halaman admin (`login.html`, `admin/dashboard.html`, `admin/laporan.html`, `admin/bendungan.html`, `admin/riwayat.html`, `admin/pengaturan.html`) hanya dapat diakses oleh akun dengan role `admin`.
- [x] Admin dapat memfilter/mengekspor laporan CSV, memperbarui status laporan beserta pengiriman notifikasi email ke pelapor, mengelola CRUD bendungan/CCTV, menambah riwayat pemantauan, dan mengganti password.

## 2. Kualitas Kode & Database
- [x] Seluruh file PHP (`api/`) bebas dari *syntax error* dan berjalan normal pada Laragon 5 dengan PHP 8.4 serta hosting InfinityFree.
- [x] Modul JavaScript (`js/`) tidak menghasilkan error konsol yang memblokir alur utama pengguna maupun admin.
- [x] Skema database (`database/schema.sql`), data awal (`database/seed.sql`), pembaruan CCTV (`database/update_cctv.sql`), serta skrip migrasi (`database/migrations/`) dapat diimpor ulang tanpa error.

## 3. Keamanan & Konfigurasi
- [x] Kredensial sensitif disimpan di `.env` dan dikecualikan melalui `.gitignore` (hanya `.env.example` yang dipublikasikan).
- [x] Autentikasi memakai session cookie (`HttpOnly`, `SameSite=Lax`, `Secure` saat HTTPS) dan password di-hash dengan `password_hash()`.
- [x] Seluruh endpoint perubahan data admin dilindungi token CSRF (`api/csrf.php`), validasi server-side, *prepared statement* PDO, serta pembatasan laju (*rate limiting*) pada login dan pengiriman laporan.
- [ ] Skrip uji coba sementara (`test_webhook.php`, `tes_email.php`, `tes_stmp.php`, `reset_lokal.php`) dibersihkan dari repository dan server produksi sebelum rilis final.

## 4. Dokumentasi, Pengujian & Rilis
- [x] `README.md` memuat 13 komponen wajib (identitas, arsitektur, instalasi Laragon 5 + PHP 8.4, konfigurasi `.env`, skema DB, API, akun/role, testing, keamanan, deployment, kontributor, AI usage, lisensi/aset).
- [ ] Dokumen pendukung lengkap di folder `docs/` (`api.md`, `erd.md`, `user-guide.md`, `security-checklist.md`, `test-report.md`, `DEFINITION_OF_DONE.md`, `PEER_REVIEW.md`) serta `AI_USAGE_LOG.md` diperbarui.
- [ ] Peer review terhadap PR/commit range proyek teman sejawat selesai didokumentasikan dan issue prioritas telah diperbaiki serta ditautkan ke commit.
- [ ] Tag rilis `v1.0.0-rc1` dibuat dan di-push ke repository GitHub (`lisyasalza-creator/portal-bendungan-tarakan`).
- [ ] Rehearsal demo dengan data realistis berhasil dijalankan pada URL deployment (`https://portal-bendungan-tarakan.infinityfreeapp.com`) dan fallback lokal Laragon 5 (`http://localhost/pemweb-obe/`).