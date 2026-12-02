<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('GET');
$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
$tahun = filter_input(INPUT_GET, 'tahun', FILTER_VALIDATE_INT);
if (!$id || !$tahun || $tahun < 2000 || $tahun > 2100) {
    kirimJson(['pesan' => 'ID bendungan dan tahun harus valid.'], 400);
}

try {
    $pdo = db();
    $ada = $pdo->prepare('SELECT id FROM bendungan WHERE id = :id');
    $ada->execute(['id' => $id]);
    if (!$ada->fetch()) {
        kirimJson(['pesan' => 'Data bendungan tidak ditemukan.'], 404);
    }
    $tahunTersedia = $pdo->prepare(
        'SELECT DISTINCT tahun FROM riwayat_bendungan
         WHERE id_bendungan = :id ORDER BY tahun DESC'
    );
    $tahunTersedia->execute(['id' => $id]);
    $daftarTahun = array_map(
        'intval',
        $tahunTersedia->fetchAll(PDO::FETCH_COLUMN)
    );
    $pernyataan = $pdo->prepare(
        'SELECT bulan, volume, tinggi_muka_air, kekeruhan, ph
         FROM riwayat_bendungan
         WHERE id_bendungan = :id AND tahun = :tahun
         ORDER BY bulan'
    );
    $pernyataan->execute(['id' => $id, 'tahun' => $tahun]);
    kirimJson([
        'data' => $pernyataan->fetchAll(),
        'tahun_tersedia' => $daftarTahun,
    ]);
} catch (Throwable $galat) {
    responsGagal($galat);
}
