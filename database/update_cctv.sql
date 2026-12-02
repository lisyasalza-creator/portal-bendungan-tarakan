USE portal_bendungan;

UPDATE bendungan
SET
  cctv_url = CASE id
    WHEN 1 THEN NULL
    WHEN 2 THEN 'cctv/video-binalatung.mp4'
    WHEN 3 THEN NULL
    WHEN 4 THEN NULL
  END,
  cctv_tipe = CASE id
    WHEN 1 THEN NULL
    WHEN 2 THEN 'video'
    WHEN 3 THEN NULL
    WHEN 4 THEN NULL
  END,
  cctv_publik = 1
WHERE id IN (1, 2, 3, 4);

SELECT id, nama, cctv_url, cctv_tipe, cctv_publik
FROM bendungan
WHERE id IN (1, 2, 3, 4)
ORDER BY id;
