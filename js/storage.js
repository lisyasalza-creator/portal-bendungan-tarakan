// storage.js - LAYER PENYIMPANAN (Modul 5: localStorage, hanya data non-sensitif)
function baca(kunci, bawaan) {
  try { return localStorage.getItem(kunci) ?? bawaan; }
  catch { return bawaan; }
}
function tulis(kunci, nilai) {
  try { localStorage.setItem(kunci, nilai); }
  catch (err) { console.warn('Gagal simpan preferensi:', err.message); }
}

export const ambilTema = () => baca('tema', 'light');
export const simpanTema = t => tulis('tema', t);
export const ambilLimit = () => Number(baca('limit', 4));
export const simpanLimit = n => tulis('limit', String(n));
