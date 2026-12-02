# Rencana Uji Portal Bendungan Tarakan

## Lingkungan uji

- Laragon 5, Apache, PHP 8.4, MySQL; URL dasar
  `http://localhost/pemweb-obe/`.
- Siapkan `.env`, skema terbaru, dan data demo lokal sebelum menjalankan kasus
  yang memerlukan database.
- Gunakan data demo yang dapat dipulihkan. Jangan menjalankan operasi hapus atau
  reset terhadap data operasional.
- Pemeriksaan HTTP non-mutasi yang dicatat pada sesi dokumentasi dilakukan pada
  2026-11-30; untuk `.env`, hanya status respons yang diperiksa dan body tidak
  dibaca.
- Kolom **Status Aktual** membedakan hasil uji yang sudah diamati dari skenario
  yang masih perlu dilakukan. "Belum diuji" bukan berarti lulus.

## Matriks pengujian

| ID | Modul/Fitur | Skenario Uji | Input/Langkah | Ekspektasi Status/Hasil | Status Aktual |
| --- | --- | --- | --- | --- | --- |
| SEC-01 | Perlindungan konfigurasi | Akses `.env` melalui HTTP. | Buka `GET /.env`; hanya catat status, jangan tampilkan/unduh isi. | `403`; isi file tidak dapat dibaca melalui HTTP. | Lulus 2026-11-30: `403`; body tidak dibaca. |
| API-01 | Daftar bendungan | Minta daftar publik. | `GET /api/bendungan.php`. | `200`, JSON berisi `data` array. | Lulus 2026-11-30: HTTP `200`; body data tidak disalin sebagai bukti. |
| API-02 | Detail bendungan | Minta ID yang tidak ada. | `GET /api/bendungan.php?id=2147483647`. | `404`, JSON berisi `pesan`. | Lulus 2026-11-30: HTTP `404`. |
| API-03 | Riwayat bendungan | ID bendungan tidak ditemukan. | `GET /api/riwayat.php?id=2147483647&tahun=2026`. | `404`, JSON berisi `pesan`. | Belum diuji pada sesi dokumentasi. |
| API-04 | Validasi parameter riwayat | ID/tahun hilang atau tahun di luar 2000–2100. | `GET /api/riwayat.php?id=x&tahun=1900`. | `400`, pesan validasi JSON. | Belum diuji pada sesi dokumentasi. |
| CSRF-01 | Laporan publik | Kirim laporan tanpa token CSRF. | `POST /api/laporan-simpan.php`, body `{}`, tanpa `X-CSRF-Token`. | `403`; tidak ada laporan tersimpan. | Lulus 2026-11-30: HTTP `403`; respons JSON. |
| VAL-01 | Validasi laporan server | Kirim JSON kosong dengan token CSRF yang valid. | Ambil token dari `GET /api/csrf.php`, lalu `POST /api/laporan-simpan.php` dengan `{}`. | `422`, pesan validasi; tidak ada laporan tersimpan. | Lulus 2026-11-30: HTTP `422`, respons JSON; payload tidak membuat laporan. |
| API-05 | Bentuk JSON | Kirim JSON tidak valid ke login dengan token CSRF valid. | `POST /api/login.php` dengan body `{`. | `400`, `Content-Type: application/json`. | Lulus sebelumnya: browser menerima `400` JSON. |
| AUTH-01 | Login metode HTTP | Gunakan metode yang tidak didukung. | `GET /api/login.php`. | `405`, header `Allow: POST`, respons JSON. | Lulus: HTTP `405` (teramati sebelumnya dan dikonfirmasi 2026-11-30). |
| AUTH-02 | Proteksi role admin | Akses ringkasan admin tanpa sesi. | `GET /api/admin/statistik.php`. | `401`; data admin tidak dikirim. | Lulus 2026-11-30: HTTP `401`. |
| AUTH-03 | Proteksi role admin laporan | Baca daftar laporan tanpa sesi admin. | `GET /api/admin/laporan.php`. | `401`, JSON tanpa data laporan. | Lulus sebelumnya: `401` teramati pada endpoint admin laporan. |
| CSRF-02 | Proteksi operasi admin | Dengan sesi admin aktif, kirim perubahan tanpa/bertoken CSRF salah. | `POST /api/admin/bendungan-crud.php` dengan data uji dan tanpa token. | `403`; database tidak berubah. | Belum diuji; memerlukan sesi admin uji. |
| LOGIN-01 | Rate limit login | Lakukan percobaan login gagal sampai ambang batas. | Dari lingkungan uji terisolasi, kirim lebih dari 10 percobaan dalam jendela 15 menit, lalu coba lagi. | Percobaan salah `401`; permintaan setelah ambang `429`; pesan tidak membocorkan akun. | Belum diuji; tidak dijalankan agar tidak mengunci IP pengembangan. |
| BND-01 | Create bendungan | Admin menambah data valid. | `POST /api/admin/bendungan-crud.php`, `aksi:"tambah"`, CSRF valid, data unik. | `201`, pesan berhasil, data muncul pada GET admin dan publik. | Belum diuji end-to-end; memerlukan sesi admin dan database uji. |
| BND-02 | Update bendungan | Admin mengubah data valid. | `POST /api/admin/bendungan-crud.php`, `aksi:"ubah"`, ID uji dan CSRF valid. | `200`, perubahan tersimpan dan tampil kembali. | Belum diuji end-to-end; memerlukan sesi admin dan database uji. |
| BND-03 | Delete bendungan | Admin mencoba menghapus data demo. | `POST /api/admin/bendungan-crud.php`, `aksi:"hapus"`, ID uji dan CSRF valid. | `200` bila tidak terikat laporan; `422` bila masih digunakan. | Belum diuji; perlu database uji yang dapat dipulihkan. |
| BND-04 | Validasi bendungan | Admin mengirim data tidak valid. | Contoh volume tampungan melebihi maksimum atau URL CCTV bukan HTTPS. | `422`; tidak ada perubahan tersimpan. | Belum diuji end-to-end; pemeriksaan validasi ada di endpoint. |
| LAP-01 | Update status laporan | Admin menyimpan status valid. | `POST /api/admin/laporan-status.php`, ID ada, status `Diproses`, CSRF valid. | `200`; status berubah. Notifikasi email ditandai pada `email_terkirim` jika email tersedia. | Belum diuji end-to-end; memerlukan sesi dan data uji. |
| LAP-02 | Hapus laporan | Admin menghapus laporan demo. | `DELETE /api/admin/laporan.php`, body `{"id":<id-uji>}`, CSRF valid. | `200`; laporan tidak lagi muncul. ID tidak ada menghasilkan `404`. | Belum diuji; perlu database uji yang dapat dipulihkan. |
| RIW-01 | Simpan riwayat | Admin mengirim data semua 12 bulan yang valid. | `POST /api/admin/riwayat-simpan.php`, 12 item berurutan, CSRF valid. | `200`; data terbaca kembali dari GET riwayat. | Belum diuji end-to-end; memerlukan sesi admin. |
| RIW-02 | Validasi riwayat | Jumlah bulan tidak tepat atau nilai di luar rentang. | Kirim 11 bulan, volume di atas maksimum, atau pH >14. | `422`; transaksi dibatalkan dan tidak ada bulan parsial tersimpan. | Belum diuji end-to-end; pemeriksaan transaksi ada di endpoint. |
| SESSION-01 | Logout | Admin keluar menggunakan metode POST. | Sesi admin dan token CSRF valid; `POST /api/logout.php`. | `200`, cookie sesi dihapus; endpoint admin berikutnya memberi `401`. | Belum diuji end-to-end; memerlukan sesi admin. |
| UI-01 | Validasi client-side laporan | Kirim form laporan kosong. | Klik kirim tanpa lokasi, bendungan, jenis, waktu, atau data wajib. | Tidak ada request simpan; error inline, `aria-invalid="true"`, fokus ke field error pertama. | Lulus sebelumnya: fokus, atribut ARIA, dan pesan error teramati di browser. |
| UI-02 | Validasi client-side login | Submit email/password kosong atau email salah. | Buka `login.html`, submit form invalid. | Pesan field tampil, `aria-invalid` disetel, fokus pindah ke input invalid; tidak mengirim login. | Lulus sebelumnya: email mendapat fokus dan `aria-invalid="true"`. |
| XSS-01 | Popup peta bendungan | Pastikan nama/data yang menyerupai HTML dianggap teks. | Gunakan fixture nama `<img src=x onerror=alert(1)>` dan buka popup peta. | Teks tampil literal; tidak ada elemen/event handler yang dieksekusi. | Pemeriksaan source sebelumnya memastikan popup memakai DOM/text; payload browser belum diuji end-to-end. |
| UI-03 | Tampilan mobile login | Uji layout viewport sempit. | Buka login pada lebar 390 px dan periksa overflow. | Tidak ada scroll horizontal yang tidak diharapkan; hierarki heading tetap satu `<h1>`. | Lulus sebelumnya: lebar dokumen tidak melebihi viewport dan satu `<h1>`. |
| DASH-01 | Ringkasan admin | Periksa kartu, laporan terbaru, daftar kondisi, dan layout responsif. | Buka dashboard dengan fixture sesi dan respons statistik; atur viewport 390, 768, dan 1440 px. | Satu `<h1>`, empat kartu, lima laporan terbaru, empat status bendungan; grid kartu 2 kolom pada layar kecil/tablet dan 4 kolom desktop; tanpa grafik dashboard. | Lulus 2026-12-01: pemeriksaan browser dengan API fixture mengonfirmasi jumlah elemen, jumlah aktif (Baru + Diproses), kolom tabel, daftar kondisi, dan breakpoint. Database langsung tidak digunakan. |
| CCTV-01 | Placeholder CCTV | Buka detail bendungan dengan `cctv_url` kosong/NULL. | Uji fixture ID 1, 3, dan 4 dengan URL/tipe `null`. | Section dan kotak tetap terlihat dengan pesan rekaman belum tersedia; tombol pemuatan tidak tampil. | Lulus 2026-11-30: ketiga fixture tampil; panel memiliki tinggi dan pesan yang diharapkan. |
| CCTV-02 | Pemutar lokal Binalatung | Buka detail ID 2 dengan path relatif. | Fixture `cctv/video-binalatung.mp4`; klik **Tampilkan CCTV**. | Elemen `<video>` muncul dengan sumber lokal yang benar; metadata media dimuat agar kontrol pemutar dapat digunakan. | Lulus 2026-11-30: elemen dan `src` sesuai, `HEAD` file `200`, metadata berdurasi 39,68 detik dimuat tanpa error. Pemutaran melalui kontrol pengguna belum dikonfirmasi. |
| CCTV-03 | URL lintas lingkungan | Pastikan URL CCTV yang didukung diterima. | Fixture path relatif, `http://localhost/...` pada lokal, dan `https://...`. | Ketiganya lolos validasi; URL HTTP localhost hanya diizinkan saat halaman lokal juga memakai host `localhost`. | Lulus 2026-11-30: tombol tampil untuk ketiga jenis fixture. |
| CCTV-04 | Simpan konfigurasi CCTV admin | Simpan URL relatif dan simpan flag publik untuk URL kosong. | Admin edit bendungan memakai `cctv/video-binalatung.mp4`, lalu kosongkan URL/tipe dengan flag publik tetap aktif. | Server menerima URL relatif dan konfigurasi tanpa rekaman; respons `200` jika data valid. | Lint PHP/JS lulus; penyimpanan end-to-end belum diuji dengan sesi admin dan database uji. |

## Pencatatan hasil

Sebelum laporan OBE diserahkan, isi status "Belum diuji" setelah pengujian aktual
dilakukan, catat tanggal/lingkungan serta bukti yang aman (status HTTP,
tangkapan layar tanpa kredensial, dan hasil query yang tidak sensitif).
Jangan mencatat token CSRF, cookie, password, isi `.env`, atau data pribadi
pelapor sebagai bukti.
