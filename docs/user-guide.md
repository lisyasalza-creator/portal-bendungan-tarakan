# Panduan Pengguna (User Guide) — Portal Bendungan Tarakan

## 1. Panduan Pengunjung (Publik)
Pengunjung dapat mengakses seluruh informasi publik tanpa perlu membuat akun atau login:
1. **Beranda (`index.html`):** Melihat ringkasan kondisi bendungan/IPA di Kota Tarakan, status terkini, dan navigasi cepat ke fitur utama.
2. **Daftar & Detail Bendungan (`bendungan.html` & `detail-bendungan.html`):**
   - Memilih bendungan (Rawasari, Binalatung, Persemaian, atau Indulung).
   - Melihat titik lokasi bendungan pada peta interaktif **Leaflet** (`#peta-bendungan`).
   - Memantau grafik riwayat tinggi muka air menggunakan **Chart.js**.
   - Memutar rekaman pemantauan CCTV (tersedia video demo untuk Bendungan Binalatung).
3. **Kirim Laporan Gangguan (`lapor.html`):**
   - Memilih bendungan terkait dan jenis gangguan (misalnya air keruh, kebocoran, kerusakan fasilitas, atau air mati).
   - Mengisi keterangan kejadian, nama pelapor, kontak/email opsional untuk menerima notifikasi pembaruan status, serta koordinat lokasi (manual atau tombol *Gunakan lokasi saya*).
   - Menekan tombol kirim dan menyimpan **Kode Tiket** unik (contoh: `TRK-YYYYMMDD-XXXX`) yang muncul sebagai bukti pelaporan.

## 2. Panduan Admin
Halaman pengelolaan hanya dapat diakses oleh akun dengan role `admin`:
1. **Login Admin (`login.html`):** Masukkan email dan password admin yang telah dibuat melalui CLI `php api/buat_admin.php <email>`.
2. **Dashboard Ringkasan (`admin/dashboard.html`):** Melihat statistik jumlah bendungan, total laporan masuk, dan distribusi status laporan.
3. **Kelola Laporan Masuk (`admin/laporan.html`):**
   - Mencari laporan berdasarkan kode tiket/pelapor dan memfilter berdasarkan status (`Baru`, `Diproses`, `Selesai`).
   - Mengubah status laporan; jika `email_pelapor` terisi, sistem otomatis mengirimkan email notifikasi pembaruan status.
   - Mengekspor daftar laporan ke format **CSV**.
4. **Kelola Data Bendungan (`admin/bendungan.html`):** Menambah, mengubah, atau menghapus data bendungan, koordinat, tinggi air, status, serta URL/file CCTV.
5. **Kelola Riwayat Pemantauan (`admin/riwayat.html`):** Menambahkan catatan riwayat tinggi air dan debit berkala untuk ditampilkan pada grafik publik.
6. **Pengaturan Akun (`admin/pengaturan.html`):** Memperbarui password akun admin yang sedang aktif.