<?php
declare(strict_types=1);

require dirname(__DIR__) . '/helpers.php';

function cctvUrlDiizinkan(string $url): bool
{
    $polaRelatif = '#^cctv/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$#D';
    if (preg_match($polaRelatif, $url) === 1) {
        return true;
    }

    try {
        $bagian = parse_url($url);
    } catch (ValueError) {
        return false;
    }
    if (!is_array($bagian)
        || !isset($bagian['scheme'], $bagian['host'])
        || isset($bagian['user'])
        || isset($bagian['pass'])
        || preg_match('/[\x00-\x20]/', $url) === 1) {
        return false;
    }

    $skema = strtolower($bagian['scheme']);
    $host = strtolower($bagian['host']);
    if ($skema === 'https') {
        return filter_var($url, FILTER_VALIDATE_URL) !== false;
    }
    return $skema === 'http'
        && $host === 'localhost'
        && filter_var($url, FILTER_VALIDATE_URL) !== false;
}

$metode = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($metode, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    kirimJson(['pesan' => 'Metode permintaan tidak didukung.'], 405);
}

if ($metode === 'GET') {
    adminAktif();
    try {
        $pdo = db();
        $daftar = $pdo->query(
            'SELECT id, nama, wilayah, tipe, kapasitas, volume_maks,
                    volume_tampungan, latitude, longitude, status,
                    tinggi_muka_air, kekeruhan, ph, cctv_url, cctv_tipe,
                    cctv_publik
             FROM bendungan ORDER BY nama'
        );
        kirimJson(['data' => $daftar->fetchAll()]);
    } catch (Throwable $galat) {
        responsGagal($galat);
    }
}

metode('POST');
adminAktif();
periksaCsrf();
$data = ambilJson();
$aksi = $data['aksi'] ?? '';
$id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);

try {
    $pdo = db();
    if ($aksi === 'hapus') {
        if (!$id) {
            kirimJson(['pesan' => 'ID bendungan tidak valid.'], 422);
        }
        $hapus = $pdo->prepare('DELETE FROM bendungan WHERE id = :id');
        $hapus->execute(['id' => $id]);
        if ($hapus->rowCount() === 0) {
            kirimJson(['pesan' => 'Bendungan tidak ditemukan.'], 404);
        }
        kirimJson(['pesan' => 'Data bendungan berhasil dihapus.']);
    }

    $nama = teksBersih($data['nama'] ?? null, 160);
    $wilayah = teksBersih($data['wilayah'] ?? null, 120);
    $tipe = teksBersih($data['tipe'] ?? null, 50);
    $status = $data['status'] ?? '';
    $kapasitas = filter_var($data['kapasitas'] ?? null, FILTER_VALIDATE_FLOAT);
    $volumeMaks = filter_var($data['volume_maks'] ?? null, FILTER_VALIDATE_FLOAT);
    $volume = filter_var($data['volume_tampungan'] ?? null, FILTER_VALIDATE_FLOAT);
    $latitude = filter_var($data['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
    $longitude = filter_var($data['longitude'] ?? null, FILTER_VALIDATE_FLOAT);
    $tinggi = filter_var($data['tinggi_muka_air'] ?? null, FILTER_VALIDATE_FLOAT);
    $kekeruhan = filter_var($data['kekeruhan'] ?? null, FILTER_VALIDATE_FLOAT);
    $ph = filter_var($data['ph'] ?? null, FILTER_VALIDATE_FLOAT);
    $nilaiCctvUrl = $data['cctv_url'] ?? '';
    $nilaiCctvTipe = $data['cctv_tipe'] ?? '';
    $cctvUrl = teksBersih($nilaiCctvUrl, 501);
    $cctvTipe = teksBersih($nilaiCctvTipe, 20);
    $cctvPublik = filter_var(
        $data['cctv_publik'] ?? false,
        FILTER_VALIDATE_BOOLEAN,
        FILTER_NULL_ON_FAILURE
    );
    $cctvValid = (
        ($nilaiCctvUrl === null || is_string($nilaiCctvUrl))
        && ($nilaiCctvTipe === null || is_string($nilaiCctvTipe))
        && mb_strlen($cctvUrl, 'UTF-8') <= 500
        && $cctvPublik !== null
    );

    if ($cctvUrl === '') {
        $cctvValid = $cctvValid && $cctvTipe === '';
        $cctvUrl = null;
        $cctvTipe = null;
    } else {
        $cctvValid = $cctvValid
            && cctvUrlDiizinkan($cctvUrl)
            && in_array($cctvTipe, ['embed', 'gambar', 'video'], true);
    }

    if ($nama === '' || $wilayah === ''
        || !in_array($tipe, ['Bendungan', 'Embung'], true)
        || !in_array($status, ['Baik', 'Perlu Cek'], true)
        || $kapasitas === false || $kapasitas <= 0
        || $volumeMaks === false || $volumeMaks <= 0
        || $volume === false || $volume < 0 || $volume > $volumeMaks
        || $latitude === false || $latitude < -90 || $latitude > 90
        || $longitude === false || $longitude < -180 || $longitude > 180
        || $tinggi === false || $tinggi < 0
        || $kekeruhan === false || $kekeruhan < 0
        || $ph === false || $ph < 0 || $ph > 14
        || !$cctvValid) {
        kirimJson(['pesan' => 'Periksa kembali data bendungan dan CCTV.'], 422);
    }

    $parameter = [
        'nama' => $nama,
        'wilayah' => $wilayah,
        'tipe' => $tipe,
        'kapasitas' => $kapasitas,
        'volume_maks' => $volumeMaks,
        'volume' => $volume,
        'latitude' => $latitude,
        'longitude' => $longitude,
        'status' => $status,
        'tinggi' => $tinggi,
        'kekeruhan' => $kekeruhan,
        'ph' => $ph,
        'cctv_url' => $cctvUrl,
        'cctv_tipe' => $cctvTipe,
        'cctv_publik' => (int) $cctvPublik,
    ];

    if ($aksi === 'ubah') {
        if (!$id) {
            kirimJson(['pesan' => 'Pilih bendungan yang akan diubah.'], 422);
        }
        $parameter['id'] = $id;
        $sql = 'UPDATE bendungan
                SET nama = :nama, wilayah = :wilayah, tipe = :tipe,
                    kapasitas = :kapasitas, volume_maks = :volume_maks,
                    volume_tampungan = :volume, latitude = :latitude,
                    longitude = :longitude, status = :status,
                    tinggi_muka_air = :tinggi, kekeruhan = :kekeruhan,
                    ph = :ph, cctv_url = :cctv_url,
                    cctv_tipe = :cctv_tipe, cctv_publik = :cctv_publik,
                    diperbarui_pada = NOW()
                WHERE id = :id';
    } elseif ($aksi === 'tambah') {
        $sql = 'INSERT INTO bendungan
                (nama, wilayah, tipe, kapasitas, volume_maks,
                 volume_tampungan, latitude, longitude, status,
                 tinggi_muka_air, kekeruhan, ph, cctv_url, cctv_tipe,
                 cctv_publik, diperbarui_pada)
                VALUES
                (:nama, :wilayah, :tipe, :kapasitas, :volume_maks,
                 :volume, :latitude, :longitude, :status,
                 :tinggi, :kekeruhan, :ph, :cctv_url, :cctv_tipe,
                 :cctv_publik, NOW())';
    } else {
        kirimJson(['pesan' => 'Aksi bendungan tidak dikenal.'], 422);
    }

    $simpan = $pdo->prepare($sql);
    $simpan->execute($parameter);
    kirimJson([
        'pesan' => $aksi === 'ubah'
            ? 'Data bendungan berhasil diperbarui.'
            : 'Data bendungan berhasil ditambahkan.',
    ], $aksi === 'tambah' ? 201 : 200);
} catch (PDOException $galat) {
    if ($galat->getCode() === '23000') {
        kirimJson([
            'pesan' => 'Bendungan tidak dapat dihapus karena masih memiliki laporan.'
        ], 422);
    }
    responsGagal($galat);
} catch (Throwable $galat) {
    responsGagal($galat);
}
