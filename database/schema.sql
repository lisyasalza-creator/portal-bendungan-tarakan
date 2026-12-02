CREATE DATABASE IF NOT EXISTS portal_bendungan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE portal_bendungan;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bendungan (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(160) NOT NULL,
  wilayah VARCHAR(120) NOT NULL,
  tipe VARCHAR(50) NOT NULL,
  kapasitas DECIMAL(12,2) NOT NULL,
  volume_maks DECIMAL(14,2) NOT NULL,
  volume_tampungan DECIMAL(14,2) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  status ENUM('Baik', 'Perlu Cek') NOT NULL DEFAULT 'Baik',
  tinggi_muka_air DECIMAL(8,2) NOT NULL DEFAULT 0,
  kekeruhan DECIMAL(8,2) NOT NULL DEFAULT 0,
  ph DECIMAL(4,2) NOT NULL DEFAULT 7,
  diperbarui_pada DATETIME NOT NULL,
  cctv_url VARCHAR(500) NULL,
  cctv_tipe ENUM('embed', 'gambar', 'video') NULL,
  cctv_publik TINYINT(1) NOT NULL DEFAULT 0,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bendungan_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS riwayat_bendungan (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_bendungan INT UNSIGNED NOT NULL,
  tahun SMALLINT UNSIGNED NOT NULL,
  bulan TINYINT UNSIGNED NOT NULL,
  volume DECIMAL(14,2) NOT NULL,
  tinggi_muka_air DECIMAL(8,2) NOT NULL,
  kekeruhan DECIMAL(8,2) NOT NULL,
  ph DECIMAL(4,2) NOT NULL,
  UNIQUE KEY uq_riwayat_bulan (id_bendungan, tahun, bulan),
  CONSTRAINT fk_riwayat_bendungan
    FOREIGN KEY (id_bendungan) REFERENCES bendungan (id)
    ON DELETE CASCADE,
  INDEX idx_riwayat_tahun_bulan (tahun, bulan)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS laporan (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kode_tiket VARCHAR(24) NOT NULL UNIQUE,
  id_bendungan INT UNSIGNED NOT NULL,
  jenis VARCHAR(60) NOT NULL,
  keterangan VARCHAR(300) NOT NULL DEFAULT '',
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  nama_pelapor VARCHAR(120) NOT NULL DEFAULT '',
  kontak VARCHAR(120) NOT NULL DEFAULT '',
  email_pelapor VARCHAR(150) NULL,
  waktu_kejadian DATETIME NOT NULL,
  status ENUM('Baru', 'Diproses', 'Selesai') NOT NULL DEFAULT 'Baru',
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_laporan_bendungan
    FOREIGN KEY (id_bendungan) REFERENCES bendungan (id),
  INDEX idx_laporan_bendungan (id_bendungan),
  INDEX idx_laporan_status (status),
  INDEX idx_laporan_dibuat (dibuat_pada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS batas_kiriman (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip_hash CHAR(64) NOT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_batas_ip_waktu (ip_hash, dibuat_pada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS percobaan_login (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip_hash CHAR(64) NOT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_percobaan_ip_waktu (ip_hash, dibuat_pada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;