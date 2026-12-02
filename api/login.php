<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('POST');
periksaCsrf();
$data = ambilJson();

$email = $data['email'] ?? null;
$sandi = $data['password'] ?? null;
if (
    !is_string($email)
    || filter_var(trim($email), FILTER_VALIDATE_EMAIL) === false
    || !is_string($sandi)
    || $sandi === ''
    || strlen($sandi) > 4096
) {
    kirimJson(['pesan' => 'Email dan password wajib diisi dengan benar.'], 422);
}
$email = trim($email);

try {
    $pdo = db();
    global $pengaturan;
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'tidak-diketahui';
    $ipHash = hash_hmac('sha256', $ip, $pengaturan['kunci_aplikasi'] ?? 'kunci_default');

    // Bersihkan log percobaan lama
    $bersihkan = $pdo->prepare(
        'DELETE FROM percobaan_login WHERE dibuat_pada < DATE_SUB(NOW(), INTERVAL 1 DAY)'
    );
    $bersihkan->execute();

    // Cek batas percobaan login
    $hitung = $pdo->prepare(
        'SELECT COUNT(*) FROM percobaan_login WHERE ip_hash = :ip AND dibuat_pada >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)'
    );
    $hitung->execute(['ip' => $ipHash]);
    if ((int) $hitung->fetchColumn() >= 10) {
        kirimJson(['pesan' => 'Terlalu banyak percobaan. Coba lagi 15 menit.'], 429);
    }

    // Ambil data user berdasarkan email
    $pernyataan = $pdo->prepare(
        'SELECT id, nama, email, password_hash, role FROM users WHERE email = :email LIMIT 1'
    );
    $pernyataan->execute(['email' => $email]);
    $pengguna = $pernyataan->fetch(PDO::FETCH_ASSOC);

    // Verifikasi password (jika gagal, catat percobaan)
    if (!$pengguna
        || $pengguna['role'] !== 'admin'
        || !password_verify($sandi, $pengguna['password_hash'])) {
        $catat = $pdo->prepare('INSERT INTO percobaan_login (ip_hash) VALUES (:ip)');
        $catat->execute(['ip' => $ipHash]);
        kirimJson(['pesan' => 'Email atau password salah.'], 401);
    }

    // Regenerasi sesi untuk keamanan
    if (!session_regenerate_id(true)) {
        throw new RuntimeException('Gagal memperbarui ID sesi.');
    }

    // Bersihkan log percobaan yang gagal karena sudah berhasil login
    $hapusPercobaan = $pdo->prepare('DELETE FROM percobaan_login WHERE ip_hash = :ip');
    $hapusPercobaan->execute(['ip' => $ipHash]);

    $_SESSION['admin'] = [
        'id' => (int) $pengguna['id'],
        'nama' => $pengguna['nama'],
        'email' => $pengguna['email'],
        'role' => $pengguna['role'],
    ];

    kirimJson([
        'pesan' => 'Berhasil masuk.',
        'admin' => $_SESSION['admin'],
        'role' => $_SESSION['admin']['role'],
        'token_csrf' => tokenCsrf(),
    ]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    kirimJson(['pesan' => 'Terjadi kesalahan pada server. Coba lagi nanti.'], 500);
}