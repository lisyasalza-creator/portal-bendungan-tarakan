// api.js - fungsi bersama untuk komunikasi dengan backend PHP
const gambarBendungan = {
  1: 'images/IPA_rawasari.jpg',
  2: 'images/IPA_binalatung.jpg',
  3: 'images/IPA_Persemaian.jpg',
  4: 'images/IPA_Indulung.jpg'
};

export async function mintaApi(url, pilihan = {}) {
  const alamat = /^https?:/.test(url)
    ? url
    : new URL(`../${url.replace(/^\/+/, '')}`, import.meta.url).href;
  const respons = await fetch(alamat, {
    ...pilihan,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(pilihan.body ? { 'Content-Type': 'application/json' } : {}),
      ...(pilihan.headers ?? {})
    }
  });
  let hasil;
  try {
    hasil = await respons.json();
  } catch {
    throw new Error('Server mengirim jawaban yang tidak dapat dibaca.');
  }
  if (!respons.ok) {
    const galat = new Error(
      hasil.pesan ?? `Permintaan gagal (${respons.status}).`
    );
    galat.status = respons.status;
    if (typeof hasil.field === 'string') galat.field = hasil.field;
    throw galat;
  }
  return hasil;
}

function sesuaikanBendungan(bendungan) {
  return {
    ...bendungan,
    id: Number(bendungan.id),
    jenis: bendungan.tipe,
    kapasitas: Number(bendungan.kapasitas),
    volume_maks: Number(bendungan.volume_maks),
    volume_tampungan: Number(bendungan.volume_tampungan),
    latitude: Number(bendungan.latitude),
    longitude: Number(bendungan.longitude),
    terisi: bendungan.volume_maks
      ? Math.round((bendungan.volume_tampungan / bendungan.volume_maks) * 100)
      : 0,
    tinggi_muka_air: Number(bendungan.tinggi_muka_air),
    kekeruhan: Number(bendungan.kekeruhan),
    ph: Number(bendungan.ph),
    foto: gambarBendungan[bendungan.id] ?? ''
  };
}

export async function ambilBendungan() {
  const hasil = await mintaApi('api/bendungan.php');
  return {
    data: hasil.data.map(sesuaikanBendungan),
    sumber: 'server'
  };
}

export async function ambilSatuBendungan(id) {
  const hasil = await mintaApi(`api/bendungan.php?id=${encodeURIComponent(id)}`);
  return sesuaikanBendungan(hasil.data);
}

export async function ambilRiwayat(id, tahun) {
  return mintaApi(
    `api/riwayat.php?id=${encodeURIComponent(id)}&tahun=${encodeURIComponent(tahun)}`
  );
}

export async function ambilTokenCsrf() {
  const hasil = await mintaApi('api/csrf.php');
  return hasil.token_csrf;
}
