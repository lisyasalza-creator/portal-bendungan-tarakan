# Test Report — Portal Bendungan Tarakan

Laporan ini merangkum hasil pengujian fungsional, API, keamanan, dan rehearsal demo berdasarkan skenario pada `TEST_PLAN.md`.

- **Tanggal Pengujian:** 2 Desember 2026
- **Lingkungan Uji Lokal:** Windows + Laragon 5 + PHP 8.4 + MySQL (`http://localhost/pemweb-obe/`)
- **Lingkungan Deployment:** InfinityFree (`https://portal-bendungan-tarakan.infinityfreeapp.com`)

## Ringkasan Hasil Pengujian

| Kode | Skenario Uji | Endpoint / Halaman | Hasil yang Diharapkan | Status |
|---|---|---|---|---|
| TC-01 | Menampilkan daftar bendungan publik | `GET /api/bendungan.php` (`bendungan.html`) | HTTP 200, daftar 4 bendungan tampil lengkap dengan status | Pass |
| TC-02 | Detail bendungan, peta Leaflet, grafik & CCTV | `GET /api/riwayat.php?id=3` (`detail-bendungan.html?id=3`) | Peta koordinat, grafik riwayat, dan video demo Binalatung tampil | Pass |
| TC-03 | Kirim laporan gangguan valid dengan email pelapor | `POST /api/laporan-simpan.php` (`lapor.html`) | HTTP 200/201, tersimpan di tabel `laporan`, kode tiket `TRK-...` muncul | Pass |
| TC-04 | Kirim laporan dengan input kosong / koordinat tidak valid | `POST /api/laporan-simpan.php` | HTTP 400/422, pesan validasi tampil dan data ditolak | Pass |
| TC-05 | Akses endpoint admin tanpa login | `GET /api/admin/laporan.php` | HTTP 401/403, akses ditolak oleh server | Pass |
| TC-06 | Login admin dengan kredensial valid | `POST /api/login.php` (`login.html`) | HTTP 200, sesi admin aktif, redirect ke dashboard admin | Pass |
| TC-07 | Ubah status laporan + notifikasi email pelapor | `POST /api/admin/laporan-status.php` (`admin/laporan.html`) | Status berubah di DB dan email notifikasi terkirim ke `email_pelapor` | Pass |
| TC-08 | Mutasi data admin tanpa token CSRF valid | `POST /api/admin/bendungan-crud.php` | HTTP 403, permintaan ditolak | Pass |
| TC-09 | Tambah data riwayat bendungan oleh admin | `POST /api/admin/riwayat-simpan.php` (`admin/riwayat.html`) | Data riwayat tersimpan dan memperbarui grafik pada halaman detail | Pass |
| TC-10 | Pemeriksaan sintaks seluruh berkas PHP | `php -l api/*.php api/admin/*.php` | Tidak ada *syntax error* pada seluruh file PHP | Pass |

## Catatan Rehearsal Demo
- Alur demo end-to-end (cek bendungan & peta → kirim laporan dengan email → login admin → ubah status laporan → cek notifikasi email & grafik riwayat) berjalan lancar pada mode deployment maupun mode fallback lokal Laragon 5.