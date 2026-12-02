<?php
declare(strict_types=1);

require dirname(__DIR__) . '/helpers.php';
require dirname(__DIR__) . '/kirim-email.php';

metode('POST');
adminAktif();
periksaCsrf();
$data = ambilJson();
$id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
$status = $data['status'] ?? '';
if (!$id || !in_array($status, ['Baru', 'Diproses', 'Selesai'], true)) {
    kirimJson(['pesan' => 'ID laporan atau status tidak valid.'], 422);
}

try {
    $pdo = db();
    $pdo->beginTransaction();
    $ambil = $pdo->prepare(
        'SELECT status, email_pelapor, kode_tiket
         FROM laporan
         WHERE id = :id
         FOR UPDATE'
    );
    $ambil->execute(['id' => $id]);
    $laporan = $ambil->fetch();
    if (!$laporan) {
        $pdo->rollBack();
        kirimJson(['pesan' => 'Laporan tidak ditemukan.'], 404);
    }
    $statusBerubah = $laporan['status'] !== $status;
    $perbarui = $pdo->prepare(
        'UPDATE laporan SET status = :status WHERE id = :id'
    );
    $perbarui->execute(['status' => $status, 'id' => $id]);
    $pdo->commit();

    $respons = ['pesan' => 'Status laporan berhasil diperbarui.'];
    $tujuan = trim((string) ($laporan['email_pelapor'] ?? ''));
    if ($statusBerubah && $tujuan !== '') {
        $respons['email_terkirim'] = kirimNotifStatus(
            $tujuan,
            (string) $laporan['kode_tiket'],
            $status
        );
    }
    kirimJson($respons);
} catch (Throwable $galat) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    responsGagal($galat);
}
