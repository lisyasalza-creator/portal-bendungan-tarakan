# Security Checklist — Portal Bendungan Tarakan

| No | Aspek Keamanan | Implementasi pada Proyek | Lokasi File | Status |
|---|---|---|---|---|
| 1 | **Autentikasi & Hashing Password** | Password admin di-hash dengan `password_hash()` dan diverifikasi dengan `password_verify()`; akun admin dibuat lewat CLI tanpa registrasi publik. | `api/login.php`, `api/buat_admin.php`, `api/admin/ganti-password.php` | Lulus |
| 2 | **Kontrol Akses Berbasis Role** | Seluruh endpoint admin memeriksa sesi aktif dan memastikan `role === 'admin'` di sisi server sebelum memproses permintaan. | `api/helpers.php`, `api/sesi.php`, `api/admin/*.php` | Lulus |
| 3 | **Keamanan Session Cookie** | Konfigurasi cookie sesi menggunakan flag `HttpOnly`, `SameSite=Lax`, serta `Secure` otomatis saat protokol HTTPS aktif. | `api/config.php`, `api/login.php` | Lulus |
| 4 | **Proteksi CSRF** | Setiap operasi `POST`/`PUT`/`DELETE` pada panel admin wajib menyertakan token CSRF valid dari sesi aktif. | `api/csrf.php`, `api/admin/*.php` | Lulus |
| 5 | **Pencegahan SQL Injection** | Seluruh query database menggunakan PDO *prepared statements* dengan parameter binding (`execute([...])`). | `api/*.php`, `api/admin/*.php` | Lulus |
| 6 | **Validasi Input & Sanitasi Output** | Validasi tipe data, panjang karakter, koordinat, dan format email dilakukan di server; rendering teks di frontend menghindari injeksi HTML mentah. | `api/laporan-simpan.php`, `api/admin/bendungan-crud.php`, `js/` | Lulus |
| 7 | **Rate Limiting (Pembatasan Laju)** | Pembatasan percobaan login dan frekuensi pengiriman laporan publik menggunakan hash alamat IP (bukan IP mentah). | `api/login.php`, `api/laporan-simpan.php` | Lulus |
| 8 | **Perlindungan Kredensial & Rahasia** | File `.env` berisi kredensial DB, `APP_KEY`, dan SMTP dikecualikan di `.gitignore` dan diblokir akses HTTP-nya melalui `.htaccess`. | `.gitignore`, `.htaccess`, `.env.example` | Lulus |