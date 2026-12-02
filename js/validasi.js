// validasi.js - pemeriksaan dasar formulir laporan sebelum dikirim
export function validasiLaporanPublik(isian, koordinat) {
  const galat = {};
  const jenisIzin = [
    'Air keruh',
    'Air mati',
    'Kebocoran',
    'Kerusakan fasilitas',
    'Lainnya'
  ];

  if (!koordinat) {
    galat.lokasi = 'Tandai lokasi kejadian pada peta.';
  }
  if (!jenisIzin.includes(isian.jenis)) {
    galat.jenis = 'Pilih jenis gangguan.';
  }
  if (!isian.id_bendungan) {
    galat.bendungan = 'Pilih bendungan atau embung.';
  }
  if (!isian.waktu_kejadian) {
    galat.waktu = 'Tanggal dan jam kejadian wajib diisi.';
  } else if (new Date(isian.waktu_kejadian) > new Date()) {
    galat.waktu = 'Tanggal dan jam kejadian tidak boleh di masa depan.';
  }
  if (isian.keterangan.length > 300) {
    galat.keterangan = 'Keterangan maksimal 300 karakter.';
  }
  return galat;
}
