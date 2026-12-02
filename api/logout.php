<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('POST');
adminAktif();
periksaCsrf();
$_SESSION = [];
$parameterCookie = session_get_cookie_params();
setcookie(session_name(), '', [
    'expires' => time() - 42000,
    'path' => $parameterCookie['path'],
    'domain' => $parameterCookie['domain'],
    'secure' => $parameterCookie['secure'],
    'httponly' => $parameterCookie['httponly'],
    'samesite' => $parameterCookie['samesite'],
]);
session_destroy();
kirimJson(['pesan' => 'Berhasil keluar.']);
