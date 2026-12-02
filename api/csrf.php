<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('GET');
kirimJson(['token_csrf' => tokenCsrf()]);
