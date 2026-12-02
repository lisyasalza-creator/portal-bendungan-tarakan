<?php
declare(strict_types=1);

require dirname(__DIR__) . '/helpers.php';

metode('GET');
adminAktif();
try {
    $pdo = db();
    if (($_GET['notifikasi'] ?? '') === '1') {
        $baru = $pdo->query(
            "SELECT COUNT(*) FROM laporan WHERE status = 'Baru'"
        )->fetchColumn();
        kirimJson(['baru' => (int) $baru]);
    }

    $jumlah = $pdo->query(
        "SELECT
          COUNT(*) AS total,
          COALESCE(SUM(status = 'Baru'), 0) AS baru,
          COALESCE(SUM(status = 'Diproses'), 0) AS diproses,
          COALESCE(SUM(status = 'Selesai'), 0) AS selesai
         FROM laporan"
    )->fetch();
    $jumlahBendungan = $pdo->query(
        "SELECT COUNT(*) AS total,
                COALESCE(SUM(status = 'Perlu Cek'), 0) AS perlu_cek
         FROM bendungan"
    )->fetch();
    $terbaru = $pdo->query(
        'SELECT l.id, l.kode_tiket, b.nama AS bendungan, l.jenis, l.status
         FROM laporan AS l
         JOIN bendungan AS b ON b.id = l.id_bendungan
         ORDER BY l.dibuat_pada DESC LIMIT 5'
    )->fetchAll();
    $daftarBendungan = $pdo->query(
        'SELECT id, nama, wilayah, status
         FROM bendungan ORDER BY nama'
    )->fetchAll();

    $ringkasan = array_map('intval', $jumlah);
    $ringkasan['bendungan'] = (int) $jumlahBendungan['total'];
    $ringkasan['bendungan_perlu_cek'] =
        (int) $jumlahBendungan['perlu_cek'];

    kirimJson([
        'ringkasan' => $ringkasan,
        'terbaru' => $terbaru,
        'bendungan' => $daftarBendungan,
    ]);
} catch (Throwable $galat) {
    responsGagal($galat);
}
