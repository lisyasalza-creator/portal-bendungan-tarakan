<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('POST');
periksaCsrf();
$data = ambilJson();
$idBendungan = filter_var(
    $data['id_bendungan'] ?? null,
    FILTER_VALIDATE_INT
);
$latitude = filter_var($data['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
$longitude = filter_var($data['longitude'] ?? null, FILTER_VALIDATE_FLOAT);
$jenisIzin = [
    'Air keruh',
    'Air mati',
    'Kebocoran',
    'Kerusakan fasilitas',
    'Lainnya',
];
$jenis = teksBersih($data['jenis'] ?? null, 60);
$nama = teksBersih($data['nama_pelapor'] ?? null, 120);
$kontak = teksBersih($data['kontak'] ?? null, 120);
$emailPelaporInput = $data['email_pelapor'] ?? '';
$keterangan = teksBersih($data['keterangan'] ?? null, 300);
$waktu = teksBersih($data['waktu_kejadian'] ?? null, 19);

if (!is_string($emailPelaporInput)) {
    kirimJson(['pesan' => 'Format email pelapor tidak valid.'], 422);
}
$emailPelapor = trim($emailPelaporInput);
if ($emailPelapor === '') {
    $emailPelapor = null;
} elseif (
    mb_strlen($emailPelapor) > 150
    || filter_var($emailPelapor, FILTER_VALIDATE_EMAIL) === false
) {
    kirimJson([
        'pesan' => 'Email pelapor harus valid dan maksimal 150 karakter.'
    ], 422);
}

foreach (['keterangan', 'nama_pelapor', 'kontak'] as $kolomTeks) {
    if (isset($data[$kolomTeks]) && !is_string($data[$kolomTeks])) {
        kirimJson(['pesan' => 'Periksa format keterangan, nama, dan kontak.'], 422);
    }
}
if (!$idBendungan || $latitude === false || $longitude === false
    || $latitude < -90 || $latitude > 90
    || $longitude < -180 || $longitude > 180) {
    kirimJson(['pesan' => 'Pilih lokasi laporan yang valid di peta.'], 422);
}
if (!in_array($jenis, $jenisIzin, true)) {
    kirimJson(['pesan' => 'Pilih jenis gangguan yang tersedia.'], 422);
}
if (mb_strlen((string) ($data['keterangan'] ?? '')) > 300
    || mb_strlen((string) ($data['nama_pelapor'] ?? '')) > 120
    || mb_strlen((string) ($data['kontak'] ?? '')) > 120) {
    kirimJson(['pesan' => 'Panjang keterangan, nama, atau kontak melewati batas.'], 422);
}
$tanggal = DateTime::createFromFormat('Y-m-d H:i:s', $waktu);
if (!$tanggal || $tanggal->format('Y-m-d H:i:s') !== $waktu
    || $tanggal > new DateTime()) {
    kirimJson(['pesan' => 'Tanggal dan jam kejadian tidak valid.'], 422);
}

try {
    $pdo = db();
    $pdo->exec(
        'DELETE FROM batas_kiriman
         WHERE dibuat_pada < DATE_SUB(NOW(), INTERVAL 1 DAY)'
    );
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'tidak-diketahui';
    global $pengaturan;
    $ipHash = hash_hmac('sha256', $ip, $pengaturan['kunci_aplikasi']);
    $hitung = $pdo->prepare(
        'SELECT COUNT(*) FROM batas_kiriman
         WHERE ip_hash = :ip AND dibuat_pada >= DATE_SUB(NOW(), INTERVAL 1 HOUR)'
    );
    $hitung->execute(['ip' => $ipHash]);
    if ((int) $hitung->fetchColumn() >= 5) {
        kirimJson(['pesan' => 'Batas kiriman tercapai. Coba lagi satu jam lagi.'], 429);
    }
    $terakhir = $pdo->prepare(
        'SELECT dibuat_pada FROM batas_kiriman
         WHERE ip_hash = :ip ORDER BY dibuat_pada DESC LIMIT 1'
    );
    $terakhir->execute(['ip' => $ipHash]);
    $waktuTerakhir = $terakhir->fetchColumn();
    if ($waktuTerakhir && strtotime($waktuTerakhir) > time() - 15) {
        kirimJson(['pesan' => 'Tunggu sebentar sebelum mengirim laporan berikutnya.'], 429);
    }

    $bendungan = $pdo->prepare('SELECT id FROM bendungan WHERE id = :id');
    $bendungan->execute(['id' => $idBendungan]);
    if (!$bendungan->fetch()) {
        kirimJson(['pesan' => 'Bendungan yang dipilih tidak ditemukan.'], 422);
    }

    $pdo->beginTransaction();
    $kode = buatKodeTiket();
    $simpan = $pdo->prepare(
        'INSERT INTO laporan
         (kode_tiket, id_bendungan, jenis, keterangan, latitude, longitude,
          nama_pelapor, kontak, email_pelapor, waktu_kejadian)
         VALUES
         (:kode, :bendungan, :jenis, :keterangan, :latitude, :longitude,
          :nama, :kontak, :email_pelapor, :waktu)'
    );
    $simpan->execute([
        'kode' => $kode,
        'bendungan' => $idBendungan,
        'jenis' => $jenis,
        'keterangan' => $keterangan,
        'latitude' => $latitude,
        'longitude' => $longitude,
        'nama' => $nama,
        'kontak' => $kontak,
        'email_pelapor' => $emailPelapor,
        'waktu' => $waktu,
    ]);
    $catatIp = $pdo->prepare(
        'INSERT INTO batas_kiriman (ip_hash) VALUES (:ip)'
    );
    $catatIp->execute(['ip' => $ipHash]);
    $pdo->commit();
    kirimJson(['pesan' => 'Laporan berhasil dikirim.', 'kode_tiket' => $kode], 201);
} catch (Throwable $galat) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    responsGagal($galat);
}
