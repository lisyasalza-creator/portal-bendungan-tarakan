<?php
// SKRIP UJI SEMENTARA. Buka lewat browser, lihat hasilnya, lalu HAPUS file ini dari hosting.
header('Content-Type: text/plain; charset=utf-8');
ini_set('display_errors', '1');
error_reporting(E_ALL);

$pengaturan = require __DIR__ . '/api/config.php';
$m = $pengaturan['mail'];
$url = $m['webhook_url'];

echo "PHP: " . PHP_VERSION . "\n";
echo "cURL aktif: " . (function_exists('curl_init') ? 'ya' : 'TIDAK') . "\n";
echo "MAIL_WEBHOOK_URL terisi: " . ($url !== '' ? 'ya' : 'TIDAK') . "\n";
echo "  diawali https://script.google.com/macros/s/ : "
    . (strpos($url, 'https://script.google.com/macros/s/') === 0 ? 'ya' : 'TIDAK') . "\n";
echo "  berakhiran /exec : " . (substr($url, -5) === '/exec' ? 'ya' : 'TIDAK') . "\n";
echo "MAIL_WEBHOOK_TOKEN: panjang " . strlen($m['webhook_token']) . " karakter (seharusnya 43)\n\n";

if ($url === '' || $m['webhook_token'] === '' || !function_exists('curl_init')) {
    exit("Berhenti: ada yang belum siap (lihat tanda TIDAK di atas).\n");
}

$payload = json_encode([
    'token' => $m['webhook_token'],
    'to' => 'lisya.salza@gmail.com',
    'name' => $m['from_name'],
    'subject' => 'Tes webhook Portal Bendungan',
    'html' => '<p>Tes berhasil. Webhook Apps Script berjalan.</p>',
    'text' => 'Tes berhasil. Webhook Apps Script berjalan.',
], JSON_UNESCAPED_UNICODE);

for ($i = 0; $i < 4; $i++) {
    $lokasi = null;
    $opsi = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HEADERFUNCTION => function ($ch, $baris) use (&$lokasi) {
            if (stripos($baris, 'location:') === 0) {
                $lokasi = trim(substr($baris, 9));
            }
            return strlen($baris);
        },
    ];
    if ($i === 0) {
        $opsi[CURLOPT_POST] = true;
        $opsi[CURLOPT_POSTFIELDS] = $payload;
        $opsi[CURLOPT_HTTPHEADER] = ['Content-Type: application/json'];
    } else {
        $opsi[CURLOPT_HTTPGET] = true;
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, $opsi);
    $balasan = curl_exec($ch);
    $kode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    echo "Langkah " . ($i + 1) . ": HTTP $kode, curl errno " . curl_errno($ch)
        . ($balasan === false ? ' (' . curl_error($ch) . ')' : '') . "\n";
    curl_close($ch);

    if ($balasan === false) {
        exit("\nGagal tersambung ke Google dari hosting ini.\n");
    }
    if ($kode >= 300 && $kode < 400 && $lokasi) {
        $url = $lokasi;
        continue;
    }
    echo "\nIsi balasan (300 karakter pertama):\n"
        . substr(trim(strip_tags((string) $balasan)), 0, 300) . "\n";
    break;
}
