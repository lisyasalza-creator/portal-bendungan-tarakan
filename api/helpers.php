<?php
declare(strict_types=1);

$pengaturan = require __DIR__ . '/config.php';
date_default_timezone_set('Asia/Makassar');
if (PHP_SAPI !== 'cli') {
    ini_set('session.gc_maxlifetime', (string) (2 * 60 * 60));
    ini_set('session.use_strict_mode', '1');
    session_set_cookie_params([
        'httponly' => true,
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
}

function db(): PDO
{
    global $pengaturan;
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $db = $pengaturan['database'];
    if (
        $db['host'] === ''
        || $db['nama'] === ''
        || $db['pengguna'] === ''
        || $pengaturan['kunci_aplikasi'] === ''
    ) {
        throw new RuntimeException('Pengaturan .env belum lengkap.');
    }
    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=utf8mb4',
        $db['host'],
        $db['nama']
    );
    $pdo = new PDO($dsn, $db['pengguna'], $db['kata_sandi'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function kirimJson(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function metode(string $diwajibkan): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $diwajibkan) {
        header('Allow: ' . $diwajibkan);
        kirimJson(['pesan' => 'Metode permintaan tidak didukung.'], 405);
    }
}

function tokenCsrf(): string
{
    if (empty($_SESSION['token_csrf'])) {
        $_SESSION['token_csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['token_csrf'];
}

function periksaCsrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($token) || !hash_equals(tokenCsrf(), $token)) {
        kirimJson(['pesan' => 'Sesi keamanan tidak valid. Muat ulang halaman.'], 403);
    }
}

function adminAktif(): array
{
    $admin = $_SESSION['admin'] ?? null;
    if (!is_array($admin) || ($admin['role'] ?? null) !== 'admin') {
        kirimJson(['pesan' => 'Silakan masuk sebagai admin terlebih dahulu.'], 401);
    }
    return $admin;
}

function ambilJson(): array
{
    $isi = file_get_contents('php://input');
    $data = json_decode($isi ?: '', true);
    if (!is_array($data)) {
        kirimJson(['pesan' => 'Format JSON tidak valid.'], 400);
    }
    return $data;
}

function buatKodeTiket(): string
{
    return 'TRK-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
}

function teksBersih(mixed $nilai, int $maksimum): string
{
    if (!is_string($nilai)) {
        return '';
    }
    return trim(mb_substr($nilai, 0, $maksimum));
}

function responsGagal(Throwable $galat): void
{
    error_log($galat->getMessage());
    kirimJson(['pesan' => 'Terjadi kesalahan pada server. Coba lagi nanti.'], 500);
}
