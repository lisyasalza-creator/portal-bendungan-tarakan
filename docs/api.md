# Dokumentasi API

Endpoint berikut mengembalikan JSON dengan `Content-Type:
application/json; charset=utf-8`. Respons sukses umumnya berbentuk objek JSON;
respons gagal menggunakan `{"pesan":"..."}` dan tidak menyertakan detail SQL.
Contoh data di bawah bersifat ilustratif.

## Ketentuan umum

- Base URL lokal: `http://localhost/pemweb-obe`.
- Browser mengirim session cookie secara same-origin. Sesi admin berlaku
  berdasarkan cookie server; endpoint admin tidak menerima role dari request
  sebagai pengganti autentikasi sesi.
- Untuk semua operasi `POST` dan `DELETE` yang dilindungi CSRF, kirim:

  ```http
  X-CSRF-Token: <token_csrf>
  Content-Type: application/json
  Accept: application/json
  ```

- Token dapat diperoleh dari `GET /api/csrf.php` atau properti
  `token_csrf` pada `GET /api/sesi.php`. Login juga mengembalikan token baru.
- Endpoint admin memerlukan sesi dengan `users.role = 'admin'`. Endpoint
  pengubah data admin memerlukan token CSRF selain sesi.
- `405` mengindikasikan metode salah; respons menyertakan header `Allow`.
- API tidak menyediakan endpoint publik untuk membaca laporan.

## Endpoint publik dan sesi

### `GET /api/bendungan.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/bendungan.php` | Daftar bendungan publik, diurutkan berdasarkan nama. | Tidak perlu | Tanpa parameter. | `200` `{"data":[]}` | `405`, `500` |
| GET | `/api/bendungan.php?id={id}` | Detail satu bendungan. | Tidak perlu | Query `id`: integer ID bendungan. | `200` `{"data":{"id":1,"nama":"Bendungan Rawasari"}}` (fields lengkap di contoh bawah) | `404` bila ID tidak valid/tidak ditemukan; `405`, `500` |

Respons daftar:

```json
{
  "data": [
    {
      "id": 1,
      "nama": "Bendungan Rawasari",
      "wilayah": "Tarakan Tengah",
      "tipe": "Bendungan",
      "kapasitas": "50.00",
      "volume_maks": "50000.00",
      "volume_tampungan": "41000.00",
      "latitude": "3.3180000",
      "longitude": "117.5750000",
      "status": "Baik",
      "tinggi_muka_air": "4.20",
      "kekeruhan": "1.20",
      "ph": "7.20",
      "diperbarui_pada": "2026-11-01 08:00:00"
    }
  ]
}
```

Detail menyertakan properti CCTV publik `cctv_url` dan `cctv_tipe` hanya jika
`cctv_publik` aktif; flag internal `cctv_publik` sendiri tidak dikirim.

### `GET /api/riwayat.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/riwayat.php?id={id}&tahun={tahun}` | Riwayat bulanan satu bendungan dan daftar tahun yang tersedia. | Tidak perlu | Query wajib: `id` integer dan `tahun` integer 2000–2100. | `200` `{"data":[],"tahun_tersedia":[]}` | `400` parameter tidak valid; `404` bendungan tidak ditemukan; `405`, `500` |

```json
{
  "data": [
    {
      "bulan": 1,
      "volume": "39000.00",
      "tinggi_muka_air": "4.85",
      "kekeruhan": "1.35",
      "ph": "7.05"
    }
  ],
  "tahun_tersedia": [2026, 2025]
}
```

### `GET /api/csrf.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/csrf.php` | Membuat atau mengambil token CSRF untuk sesi saat ini. | Tidak perlu; endpoint ini menerbitkan token. | Tanpa parameter. | `200` `{"token_csrf":"<token>"}` | `405` |

```json
{"token_csrf":"<token-acak-dari-sesi>"}
```

### `GET /api/sesi.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/sesi.php` | Memeriksa status sesi admin dan menyediakan token CSRF. | Tidak perlu; respons menunjukkan status sesi. | Tanpa parameter. | `200` `{"masuk":false,"role":null,"admin":null,"token_csrf":"<token>"}` | `405` |

Saat belum login:

```json
{
  "masuk": false,
  "role": null,
  "admin": null,
  "token_csrf": "<token-acak-dari-sesi>"
}
```

### `POST /api/login.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/login.php` | Membuat sesi admin setelah kredensial diverifikasi. | Tidak perlu sesi admin; wajib token CSRF dari sesi login. | JSON `email` dan `password`; password maksimal 4096 byte. | `200` `{"pesan":"Berhasil masuk.","admin":{"id":1,"nama":"Admin Portal","email":"admin@example.com","role":"admin"},"role":"admin","token_csrf":"<token>"}` | `400` JSON tidak valid; `401` kredensial salah atau akun bukan admin; `403` CSRF; `405`; `422` input tidak valid; `429` batas percobaan; `500` kesalahan server |

```json
{
  "pesan": "Berhasil masuk.",
  "admin": {
    "id": 1,
    "nama": "Admin Portal",
    "email": "admin@example.com",
    "role": "admin"
  },
  "role": "admin",
  "token_csrf": "<token-csrf-baru>"
}
```

Rate limit: 10 percobaan dalam 15 menit per hash IP. Percobaan gagal
dikembalikan sebagai `401`; setelah batas tercapai endpoint mengembalikan `429`.

### `POST /api/logout.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/logout.php` | Menghapus sesi admin dan cookie sesi. | Wajib sesi admin dan token CSRF. | Tanpa body; header CSRF wajib. | `200` `{"pesan":"Berhasil keluar."}` | `401` tidak login; `403` CSRF; `405` |

```json
{"pesan":"Berhasil keluar."}
```

### `POST /api/laporan-simpan.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/laporan-simpan.php` | Membuat laporan publik dan mengembalikan kode tiket. | Tidak perlu login; wajib token CSRF. | JSON: `id_bendungan`, `jenis`, `keterangan`, `nama_pelapor`, `kontak`, `email_pelapor`, `waktu_kejadian`, `latitude`, `longitude`. | `201` `{"pesan":"Laporan berhasil dikirim.","kode_tiket":"TRK-20261130-A1B2"}` | `400` JSON tidak valid; `403` CSRF; `405`; `422` validasi; `429` rate limit; `500` |

Ketentuan input: `jenis` salah satu dari `Air keruh`, `Air mati`,
`Kebocoran`, `Kerusakan fasilitas`, `Lainnya`; keterangan maksimal 300
karakter, nama dan kontak masing-masing 120 karakter. Email boleh kosong atau
valid dan maksimal 150 karakter. Waktu memakai format `YYYY-MM-DD HH:MM:SS`
dan tidak boleh di masa depan. Koordinat harus dalam rentang lintang -90…90
dan bujur -180…180. Bendungan harus ada.

```json
{
  "pesan": "Laporan berhasil dikirim.",
  "kode_tiket": "TRK-20261130-A1B2"
}
```

Rate limit pengiriman: paling banyak 5 laporan per jam untuk hash IP dan jeda
minimal 15 detik antarkiriman. Pelapor anonim tidak mendapat endpoint untuk
menarik status atau isi laporan.

## Endpoint admin

Semua endpoint pada bagian ini memerlukan session admin. Untuk metode yang
mengubah data, CSRF juga wajib.

### `GET /api/admin/statistik.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/admin/statistik.php` | Ringkasan jumlah laporan, lima laporan terbaru, dan status seluruh bendungan. | Wajib sesi admin; CSRF tidak diperlukan untuk GET. | Opsional `notifikasi=1` untuk hanya mendapatkan jumlah laporan berstatus Baru. | `200` `{"ringkasan":{},"terbaru":[],"bendungan":[]}` | `401`, `405`, `500` |

```json
{
  "ringkasan": {
    "total": 12,
    "baru": 3,
    "diproses": 4,
    "selesai": 5,
    "bendungan": 4,
    "bendungan_perlu_cek": 1
  },
  "terbaru": [
    {
      "id": 5,
      "kode_tiket": "TRK-20261130-A1B2",
      "bendungan": "Bendungan Rawasari",
      "jenis": "Air keruh",
      "status": "Baru"
    }
  ],
  "bendungan": [
    {
      "id": 1,
      "nama": "Bendungan Rawasari",
      "wilayah": "Tarakan Tengah",
      "status": "Baik"
    }
  ]
}
```

Untuk `?notifikasi=1`, respons ringkas berbentuk `{"baru":3}`.

### `GET|POST /api/admin/bendungan-crud.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/admin/bendungan-crud.php` | Daftar penuh bendungan untuk admin, termasuk konfigurasi CCTV. | Wajib sesi admin. | Tanpa parameter. | `200` `{"data":[]}` | `401`, `405`, `500` |
| POST | `/api/admin/bendungan-crud.php` | Tambah, ubah, atau hapus bendungan. | Wajib sesi admin dan CSRF. | JSON `aksi`: `tambah`, `ubah`, atau `hapus`. Tambah/ubah memerlukan data bendungan; ubah/hapus juga memerlukan `id`. | `201` `{"pesan":"Data bendungan berhasil ditambahkan."}`; `200` ubah/hapus masing-masing mengembalikan pesan berhasil diperbarui/dihapus. | `400` JSON tidak valid; `401`; `403` CSRF; `404` ID tidak ditemukan; `405`; `422` validasi/relasi; `500` |

Body tambah/ubah mencakup `nama`, `wilayah`, `tipe` (`Bendungan` atau
`Embung`), `status` (`Baik` atau `Perlu Cek`), `kapasitas`, `volume_maks`,
`volume_tampungan`, `tinggi_muka_air`, `kekeruhan`, `ph`, `latitude`,
`longitude`, `cctv_url`, `cctv_tipe`, dan `cctv_publik`. Nilai numerik,
rentang koordinat, volume, pH 0–14, serta URL CCTV HTTPS, HTTP localhost
(untuk situs lokal), atau path relatif aman di bawah `cctv/` divalidasi.
URL dan tipe boleh `null`/kosong sementara `cctv_publik` tetap `true`; halaman
detail akan menampilkan pesan bahwa rekaman belum tersedia.

Tambah:

```json
{
  "aksi": "tambah",
  "nama": "Bendungan Contoh",
  "wilayah": "Tarakan Barat",
  "tipe": "Bendungan",
  "status": "Baik",
  "kapasitas": 30,
  "volume_maks": 30000,
  "volume_tampungan": 21000,
  "tinggi_muka_air": 3.5,
  "kekeruhan": 1.2,
  "ph": 7,
  "latitude": 3.31,
  "longitude": 117.61,
  "cctv_url": "",
  "cctv_tipe": "",
  "cctv_publik": false
}
```

```json
{"pesan":"Data bendungan berhasil ditambahkan."}
```

Hapus memakai `{"aksi":"hapus","id":1}`. Menghapus bendungan yang masih
memiliki laporan ditolak dengan `422`.

### `GET|DELETE /api/admin/laporan.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/admin/laporan.php` | Daftar laporan admin dengan filter, pencarian, pengurutan, paginasi, atau data ekspor. | Wajib sesi admin. | Query opsional: `status`, `jenis`, `bendungan`, `cari`, `mulai`, `akhir`, `urut`, `arah`, `halaman`, `batas`, `ekspor=1`. | `200` `{"data":[],"total":0,"halaman":1,"batas":10}` | `400` ID detail tidak valid; `401`, `405`, `500` |
| GET | `/api/admin/laporan.php?filter_data=1` | Data pilihan filter: jenis laporan dan daftar bendungan. | Wajib sesi admin. | `filter_data=1`. | `200` `{"jenis":[],"bendungan":[]}` | `401`, `405`, `500` |
| GET | `/api/admin/laporan.php?id={id}` | Detail satu laporan admin. | Wajib sesi admin. | Query `id`. | `200` `{"data":{"id":8,"kode_tiket":"TRK-20261130-A1B2"}}` (fields lengkap di contoh bawah) | `400` ID tidak valid; `401`, `404`, `405`, `500` |
| DELETE | `/api/admin/laporan.php` | Hapus laporan. | Wajib sesi admin dan CSRF. | JSON `id`. | `200` `{"pesan":"Laporan berhasil dihapus."}` | `400` JSON tidak valid; `401`, `403` CSRF; `404`; `405`; `422` ID tidak valid; `500` |

Filter `status` yang diterapkan: `Baru`, `Diproses`, `Selesai`; nilai lain
tidak menambahkan filter status. `urut` dibatasi ke `kode_tiket`, `bendungan`,
`jenis`, `waktu_kejadian`, `status`, atau `dibuat_pada`. `arah` adalah `ASC`
atau `DESC`. Filter tanggal `mulai` dan `akhir` memakai format `YYYY-MM-DD`.
Paginasi membatasi `batas` ke 5–100; `ekspor=1` mengembalikan semua hasil JSON
terfilter untuk dibuat menjadi CSV di browser.

Contoh daftar:

```json
{
  "data": [
    {
      "id": 8,
      "kode_tiket": "TRK-20261130-A1B2",
      "id_bendungan": 1,
      "bendungan": "Bendungan Rawasari",
      "jenis": "Air keruh",
      "keterangan": "Warna air berubah.",
      "latitude": "3.3100000",
      "longitude": "117.6100000",
      "nama_pelapor": "Pelapor",
      "kontak": "",
      "waktu_kejadian": "2026-11-30 08:00:00",
      "status": "Baru",
      "dibuat_pada": "2026-11-30 08:05:00"
    }
  ],
  "total": 1,
  "halaman": 1,
  "batas": 10
}
```

`GET ?filter_data=1` merespons `{"jenis":["Air keruh"],"bendungan":[{"id":1,"nama":"Bendungan Rawasari"}]}`.
Detail mengembalikan objek laporan dalam properti `data`, termasuk
`email_pelapor`.

### `POST /api/admin/laporan-status.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/admin/laporan-status.php` | Memperbarui status laporan dan mengirim email jika status berubah serta email pelapor tersedia. | Wajib sesi admin dan CSRF. | JSON `id` dan `status`: `Baru`, `Diproses`, atau `Selesai`. | `200` `{"pesan":"Status laporan berhasil diperbarui.","email_terkirim":true}` (email flag opsional) | `400` JSON tidak valid; `401`; `403` CSRF; `404`; `405`; `422`; `500` |

```json
{"id":8,"status":"Diproses"}
```

Respons selalu berisi pesan sukses. Jika email pelapor tersedia dan status
berubah, respons juga berisi `email_terkirim` (`true` atau `false`).

### `POST /api/admin/riwayat-simpan.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/admin/riwayat-simpan.php` | Menyimpan atau memperbarui data riwayat 12 bulan. | Wajib sesi admin dan CSRF. | JSON `id_bendungan`, `tahun` 2000–2100, `bulan` berisi tepat 12 item berurutan. Setiap item berisi `bulan`, `volume`, `tinggi_muka_air`, `kekeruhan`, `ph`. | `200` `{"pesan":"Data riwayat 12 bulan berhasil disimpan."}` | `400` JSON tidak valid; `401`; `403` CSRF; `404` bendungan; `405`; `422`; `500` |

Contoh bentuk request (isi bulan 3–12 dengan struktur nilai yang sama):

```json
{
  "id_bendungan": 1,
  "tahun": 2026,
  "bulan": [
    {"bulan":1,"volume":39000,"tinggi_muka_air":4.8,"kekeruhan":1.2,"ph":7},
    {"bulan":2,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":3,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":4,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":5,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":6,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":7,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":8,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":9,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":10,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":11,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7},
    {"bulan":12,"volume":38000,"tinggi_muka_air":4.7,"kekeruhan":1.3,"ph":7}
  ]
}
```

Volume tidak boleh negatif atau melebihi `volume_maks`; tinggi muka air dan
kekeruhan tidak boleh negatif; pH 0–14. Pasangan bendungan/tahun/bulan yang
sudah ada diperbarui.

### `POST /api/admin/ganti-password.php`

| Method | Path | Tujuan | Autentikasi/CSRF | Parameter/Request Body | Contoh Response Sukses | Status code error |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/admin/ganti-password.php` | Memperbarui nama/email admin, dan password jika password baru diberikan. | Wajib sesi admin dan CSRF. | JSON `nama`, `email`, `password_lama`, `password_baru`. Nama/email wajib; password lama wajib benar; password baru kosong berarti tidak mengganti password, jika diisi minimal 10 karakter. | `200` `{"pesan":"Profil admin berhasil diperbarui."}` | `400` JSON tidak valid; `401`; `403` password lama salah atau CSRF tidak valid; `405`; `422` validasi/email duplikat; `500` |

```json
{"pesan":"Profil admin berhasil diperbarui."}
```

Error validasi dapat menyertakan `field` (contoh `password_baru`) agar frontend
dapat menandai input yang terkait.

## Bukan endpoint HTTP

| Path | Jenis | Keterangan |
| --- | --- | --- |
| `api/buat_admin.php` | CLI | Buat/reset admin dengan `php api/buat_admin.php email@contoh.com`; akses HTTP ditolak (`403`). |
| `api/kirim-email.php` | Helper internal | Dipanggil oleh `api/admin/laporan-status.php`; akses langsung HTTP menjawab `404`. |

