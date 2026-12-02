ALTER TABLE bendungan
  ADD COLUMN cctv_url VARCHAR(500) NULL AFTER diperbarui_pada,
  ADD COLUMN cctv_tipe ENUM('embed', 'gambar', 'video') NULL AFTER cctv_url,
  ADD COLUMN cctv_publik TINYINT(1) NOT NULL DEFAULT 0 AFTER cctv_tipe;
