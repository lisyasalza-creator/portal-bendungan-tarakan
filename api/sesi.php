<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('GET');
$admin = $_SESSION['admin'] ?? null;
$masuk = is_array($admin) && ($admin['role'] ?? null) === 'admin';
kirimJson([
    'masuk' => $masuk,
    'role' => $masuk ? $admin['role'] : null,
    'admin' => $masuk ? $admin : null,
    'token_csrf' => tokenCsrf(),
]);
