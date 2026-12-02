
USE portal_bendungan;

INSERT INTO bendungan (
  id, nama, wilayah, tipe, kapasitas, volume_maks, volume_tampungan,
  latitude, longitude, status, tinggi_muka_air, kekeruhan, ph, diperbarui_pada,
  cctv_url, cctv_tipe, cctv_publik
) VALUES
  (1, 'Bendungan Rawasari', 'Tarakan Tengah', 'Bendungan', 50, 50000, 41000, 3.3180000, 117.5750000, 'Baik', 4.20, 1.20, 7.20, '2026-11-01 08:00:00', NULL, NULL, 1),
  (2, 'Bendungan Binalatung', 'Tarakan Timur', 'Bendungan', 30, 30000, 22200, 3.2700000, 117.6900000, 'Baik', 3.70, 2.80, 7.00, '2026-11-01 08:00:00', 'cctv/video-binalatung.mp4', 'video', 1),
  (3, 'Embung Persemaian', 'Tarakan Barat', 'Embung', 25, 25000, 10250, 3.3900000, 117.5700000, 'Perlu Cek', 2.10, 6.50, 6.80, '2026-11-01 08:00:00', NULL, NULL, 1),
  (4, 'Embung Indulung', 'Tarakan Utara', 'Embung', 40, 40000, 27200, 3.4500000, 117.6000000, 'Baik', 3.40, 1.50, 7.10, '2026-11-01 08:00:00', NULL, NULL, 1)
ON DUPLICATE KEY UPDATE
  nama = VALUES(nama),
  cctv_url = VALUES(cctv_url),
  cctv_tipe = VALUES(cctv_tipe),
  cctv_publik = VALUES(cctv_publik);

-- Angka berikut hanya contoh pola musiman, bukan catatan pemantauan resmi.
INSERT INTO riwayat_bendungan (
  id_bendungan, tahun, bulan, volume, tinggi_muka_air, kekeruhan, ph
)
SELECT
  b.id,
  2026,
  m.bulan,
  ROUND(b.volume_maks * m.persen_volume / 100, 2),
  ROUND(1.6 + m.persen_volume / 24, 2),
  ROUND(CASE WHEN b.id = 3 THEN 3.8 + m.bulan * 0.22 ELSE 1.1 + (m.bulan MOD 4) * 0.25 END, 2),
  ROUND(CASE WHEN b.id = 3 THEN 7.1 - m.bulan * 0.025 ELSE 7.0 + (m.bulan MOD 3) * 0.05 END, 2)
FROM bendungan AS b
CROSS JOIN (
  SELECT 1 AS bulan, 78 AS persen_volume
  UNION ALL SELECT 2, 76
  UNION ALL SELECT 3, 73
  UNION ALL SELECT 4, 69
  UNION ALL SELECT 5, 65
  UNION ALL SELECT 6, 62
  UNION ALL SELECT 7, 60
  UNION ALL SELECT 8, 63
  UNION ALL SELECT 9, 67
  UNION ALL SELECT 10, 72
  UNION ALL SELECT 11, 76
  UNION ALL SELECT 12, 80
) AS m
ON DUPLICATE KEY UPDATE volume = VALUES(volume);
