<?php
declare(strict_types=1);

require dirname(__DIR__) . '/helpers.php';

metode('POST');
adminAktif();
periksaCsrf();
$data = ambilJson();
$id = filter_var($data['id_bendungan'] ?? null, FILTER_VALIDATE_INT);
$tahun = filter_var($data['tahun'] ?? null, FILTER_VALIDATE_INT);
$bulanData = $data['bulan'] ?? null;

if (!$id || !$tahun || $tahun < 2000 || $tahun > 2100
    || !is_array($bulanData) || count($bulanData) !== 12) {
    kirimJson(['pesan' => 'Pilih bendungan, tahun, dan 12 bulan data.'], 422);
}

try {
    $pdo = db();
    $cek = $pdo->prepare(
        'SELECT volume_maks FROM bendungan WHERE id = :id'
    );
    $cek->execute(['id' => $id]);
    $bendungan = $cek->fetch();
    if (!$bendungan) {
        kirimJson(['pesan' => 'Bendungan tidak ditemukan.'], 404);
    }

    $simpan = $pdo->prepare(
        'INSERT INTO riwayat_bendungan
         (id_bendungan, tahun, bulan, volume, tinggi_muka_air, kekeruhan, ph)
         VALUES
         (:id, :tahun, :bulan, :volume, :tinggi, :kekeruhan, :ph)
         ON DUPLICATE KEY UPDATE
           volume = VALUES(volume),
           tinggi_muka_air = VALUES(tinggi_muka_air),
           kekeruhan = VALUES(kekeruhan),
           ph = VALUES(ph)'
    );
    $pdo->beginTransaction();
    foreach ($bulanData as $indeks => $baris) {
        $bulan = filter_var($baris['bulan'] ?? null, FILTER_VALIDATE_INT);
        $volume = filter_var($baris['volume'] ?? null, FILTER_VALIDATE_FLOAT);
        $tinggi = filter_var($baris['tinggi_muka_air'] ?? null, FILTER_VALIDATE_FLOAT);
        $kekeruhan = filter_var($baris['kekeruhan'] ?? null, FILTER_VALIDATE_FLOAT);
        $ph = filter_var($baris['ph'] ?? null, FILTER_VALIDATE_FLOAT);
        if ($bulan !== $indeks + 1
            || $volume === false || $volume < 0
            || $volume > (float) $bendungan['volume_maks']
            || $tinggi === false || $tinggi < 0
            || $kekeruhan === false || $kekeruhan < 0
            || $ph === false || $ph < 0 || $ph > 14) {
            $pdo->rollBack();
            kirimJson([
                'pesan' => 'Periksa nilai volume, tinggi muka air, kekeruhan, dan pH.'
            ], 422);
        }
        $simpan->execute([
            'id' => $id,
            'tahun' => $tahun,
            'bulan' => $bulan,
            'volume' => $volume,
            'tinggi' => $tinggi,
            'kekeruhan' => $kekeruhan,
            'ph' => $ph,
        ]);
    }
    $pdo->commit();
    kirimJson(['pesan' => 'Data riwayat 12 bulan berhasil disimpan.']);
} catch (Throwable $galat) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    responsGagal($galat);
}
