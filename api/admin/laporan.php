<?php
declare(strict_types=1);

require dirname(__DIR__) . '/helpers.php';

if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'DELETE'], true)) {
    header('Allow: GET, DELETE');
    kirimJson(['pesan' => 'Metode permintaan tidak didukung.'], 405);
}
adminAktif();
$metode = $_SERVER['REQUEST_METHOD'] ?? '';

if ($metode === 'DELETE') {
    periksaCsrf();
    $data = ambilJson();
    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) {
        kirimJson(['pesan' => 'ID laporan tidak valid.'], 422);
    }
    try {
        $hapus = db()->prepare('DELETE FROM laporan WHERE id = :id');
        $hapus->execute(['id' => $id]);
        if ($hapus->rowCount() === 0) {
            kirimJson(['pesan' => 'Laporan tidak ditemukan.'], 404);
        }
        kirimJson(['pesan' => 'Laporan berhasil dihapus.']);
    } catch (Throwable $galat) {
        responsGagal($galat);
    }
}

try {
    $pdo = db();
    if (isset($_GET['id'])) {
        $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);
        if (!$id) {
            kirimJson(['pesan' => 'ID laporan tidak valid.'], 400);
        }
        $detail = $pdo->prepare(
            'SELECT l.id, l.kode_tiket, l.id_bendungan,
                    b.nama AS bendungan, l.jenis, l.keterangan,
                    l.latitude, l.longitude, l.nama_pelapor, l.kontak,
                    l.email_pelapor,
                    l.waktu_kejadian, l.status, l.dibuat_pada
             FROM laporan AS l
             JOIN bendungan AS b ON b.id = l.id_bendungan
             WHERE l.id = :id'
        );
        $detail->execute(['id' => $id]);
        $laporan = $detail->fetch();
        if (!$laporan) {
            kirimJson(['pesan' => 'Laporan tidak ditemukan.'], 404);
        }
        kirimJson(['data' => $laporan]);
    }

    if (($_GET['filter_data'] ?? '') === '1') {
        $jenis = $pdo->query(
            'SELECT DISTINCT jenis FROM laporan ORDER BY jenis'
        )->fetchAll(PDO::FETCH_COLUMN);
        $bendungan = $pdo->query(
            'SELECT id, nama FROM bendungan ORDER BY nama'
        )->fetchAll();
        kirimJson(['jenis' => $jenis, 'bendungan' => $bendungan]);
    }

    $status = trim((string) ($_GET['status'] ?? 'Semua'));
    $jenis = trim((string) ($_GET['jenis'] ?? 'Semua'));
    $idBendungan = filter_var(
        $_GET['bendungan'] ?? '',
        FILTER_VALIDATE_INT
    );
    $cari = trim((string) ($_GET['cari'] ?? ''));
    $mulai = trim((string) ($_GET['mulai'] ?? ''));
    $akhir = trim((string) ($_GET['akhir'] ?? ''));
    $syarat = [];
    $parameter = [];

    if (in_array($status, ['Baru', 'Diproses', 'Selesai'], true)) {
        $syarat[] = 'l.status = :status';
        $parameter['status'] = $status;
    }
    if ($jenis !== '' && $jenis !== 'Semua') {
        $syarat[] = 'l.jenis = :jenis';
        $parameter['jenis'] = $jenis;
    }
    if ($idBendungan) {
        $syarat[] = 'l.id_bendungan = :id_bendungan';
        $parameter['id_bendungan'] = $idBendungan;
    }
    if ($cari !== '') {
        $syarat[] = '(l.kode_tiket LIKE :cari_tiket
                      OR b.nama LIKE :cari_bendungan
                      OR l.jenis LIKE :cari_jenis
                      OR l.nama_pelapor LIKE :cari_pelapor)';
        $nilaiCari = '%' . mb_substr($cari, 0, 100) . '%';
        $parameter['cari_tiket'] = $nilaiCari;
        $parameter['cari_bendungan'] = $nilaiCari;
        $parameter['cari_jenis'] = $nilaiCari;
        $parameter['cari_pelapor'] = $nilaiCari;
    }
    if ($mulai !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $mulai)) {
        $syarat[] = 'l.waktu_kejadian >= :mulai';
        $parameter['mulai'] = $mulai . ' 00:00:00';
    }
    if ($akhir !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $akhir)) {
        $syarat[] = 'l.waktu_kejadian <= :akhir';
        $parameter['akhir'] = $akhir . ' 23:59:59';
    }
    $where = $syarat ? ' WHERE ' . implode(' AND ', $syarat) : '';

    $kolomUrut = [
        'kode_tiket' => 'l.kode_tiket',
        'bendungan' => 'b.nama',
        'jenis' => 'l.jenis',
        'waktu_kejadian' => 'l.waktu_kejadian',
        'status' => 'l.status',
        'dibuat_pada' => 'l.dibuat_pada',
    ];
    $sort = $kolomUrut[$_GET['urut'] ?? 'dibuat_pada'] ?? 'l.dibuat_pada';
    $arah = strtoupper((string) ($_GET['arah'] ?? 'DESC')) === 'ASC'
        ? 'ASC'
        : 'DESC';
    $ekspor = ($_GET['ekspor'] ?? '') === '1';
    $halaman = max(1, (int) ($_GET['halaman'] ?? 1));
    $batas = min(100, max(5, (int) ($_GET['batas'] ?? 10)));

    $hitung = $pdo->prepare(
        'SELECT COUNT(*) FROM laporan AS l
         JOIN bendungan AS b ON b.id = l.id_bendungan' . $where
    );
    $hitung->execute($parameter);
    $total = (int) $hitung->fetchColumn();

    $sql = 'SELECT l.id, l.kode_tiket, l.id_bendungan,
                   b.nama AS bendungan, l.jenis, l.keterangan,
                   l.latitude, l.longitude, l.nama_pelapor, l.kontak,
                   l.waktu_kejadian, l.status, l.dibuat_pada
            FROM laporan AS l
            JOIN bendungan AS b ON b.id = l.id_bendungan'
        . $where . ' ORDER BY ' . $sort . ' ' . $arah;
    if (!$ekspor) {
        $sql .= ' LIMIT :batas OFFSET :offset';
    }
    $daftar = $pdo->prepare($sql);
    foreach ($parameter as $kunci => $nilai) {
        $daftar->bindValue(':' . $kunci, $nilai);
    }
    if (!$ekspor) {
        $daftar->bindValue(':batas', $batas, PDO::PARAM_INT);
        $daftar->bindValue(':offset', ($halaman - 1) * $batas, PDO::PARAM_INT);
    }
    $daftar->execute();
    kirimJson([
        'data' => $daftar->fetchAll(),
        'total' => $total,
        'halaman' => $halaman,
        'batas' => $batas,
    ]);
} catch (Throwable $galat) {
    responsGagal($galat);
}
