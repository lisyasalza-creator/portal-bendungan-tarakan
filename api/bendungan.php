<?php
declare(strict_types=1);

require __DIR__ . '/helpers.php';

metode('GET');
try {
    $pdo = db();
    if (isset($_GET['id'])) {
        $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
        if (!$id) {
            kirimJson(['pesan' => 'Data bendungan tidak ditemukan.'], 404);
        }
        $pernyataan = $pdo->prepare(
            'SELECT id, nama, wilayah, tipe, kapasitas, volume_maks,
                    volume_tampungan, latitude, longitude, status,
                    tinggi_muka_air, kekeruhan, ph, diperbarui_pada,
                    cctv_url, cctv_tipe, cctv_publik
             FROM bendungan WHERE id = :id'
        );
        $pernyataan->execute(['id' => $id]);
        $bendungan = $pernyataan->fetch();
        if (!$bendungan) {
            kirimJson(['pesan' => 'Data bendungan tidak ditemukan.'], 404);
        }
        if ((int) $bendungan['cctv_publik'] !== 1) {
            unset($bendungan['cctv_url'], $bendungan['cctv_tipe']);
        }
        unset($bendungan['cctv_publik']);
        kirimJson(['data' => $bendungan]);
    }

    $pernyataan = $pdo->query(
        'SELECT id, nama, wilayah, tipe, kapasitas, volume_maks,
                volume_tampungan, latitude, longitude, status,
                tinggi_muka_air, kekeruhan, ph, diperbarui_pada
         FROM bendungan ORDER BY nama'
    );
    kirimJson(['data' => $pernyataan->fetchAll()]);
} catch (Throwable $galat) {
    responsGagal($galat);
}
