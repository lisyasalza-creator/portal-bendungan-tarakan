<?php
declare(strict_types=1);

$jalurEnv = dirname(__DIR__) . '/.env';
$env = is_file($jalurEnv)
    ? parse_ini_file($jalurEnv, false, INI_SCANNER_RAW)
    : false;
$env = is_array($env) ? $env : [];

return [
    'database' => [
        'host' => $env['DB_HOST'] ?? '',
        'nama' => $env['DB_NAME'] ?? '',
        'pengguna' => $env['DB_USER'] ?? '',
        'kata_sandi' => $env['DB_PASSWORD'] ?? '',
    ],
    'kunci_aplikasi' => $env['APP_KEY'] ?? '',
    'mail' => [
        'host' => $env['MAIL_HOST'] ?? 'smtp.gmail.com',
        'port' => (int) ($env['MAIL_PORT'] ?? 587),
        'user' => $env['MAIL_USER'] ?? '',
        'password' => $env['MAIL_PASSWORD'] ?? '',
        'from_name' => $env['MAIL_FROM_NAME'] ?? 'Portal Bendungan Tarakan',
        'ca_file' => $env['MAIL_CA_FILE'] ?? '',
    ],
];
