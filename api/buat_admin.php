<?php
declare(strict_types=1);

// api/buat_admin.php - bikin atau reset akun admin. Jalankan dari Terminal Laragon:
//   php api/buat_admin.php email@contoh.com
// Password diketik saat diminta, tidak disimpan di file mana pun.
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['pesan' => 'Sumber daya tidak diizinkan.']);
    exit;
}

require __DIR__ . '/helpers.php';

$email = trim($argv[1] ?? '');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    exit("Cara pakai: php api/buat_admin.php email@contoh.com\n");
}

echo "Password baru (minimal 8 karakter): ";
$sandi = trim((string) fgets(STDIN));
if (strlen($sandi) < 8) {
    exit("Password terlalu pendek.\n");
}

try {
    $stmt = db()->prepare(
        "INSERT INTO users (nama, email, password_hash, role)
         VALUES ('Admin Portal', :email, :hash, 'admin')
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'admin'"
    );
    $stmt->execute(['email' => $email, 'hash' => password_hash($sandi, PASSWORD_DEFAULT)]);
    echo "Beres. Admin $email siap dipakai login.\n";
} catch (Throwable $e) {
    error_log($e->getMessage());
    fwrite(STDERR, "Gagal membuat akun admin. Periksa konfigurasi dan database.\n");
    exit(1);
}