// utils.js - LAYER LOGIKA (Modul 4: array method, fungsi kecil, export/import)

// bikin elemen tanpa innerHTML (Modul 5: aman dari XSS)
export function el(tag, atribut = {}, ...isi) {
  const node = document.createElement(tag);
  for (const [kunci, nilai] of Object.entries(atribut)) {
    if (kunci === 'class') node.className = nilai;
    else node.setAttribute(kunci, nilai);
  }
  for (const anak of isi) {
    if (anak === null || anak === undefined) continue;
    node.append(anak instanceof Node ? anak : document.createTextNode(String(anak)));
  }
  return node;
}

export function hitungRingkasan(data) {
  if (!Array.isArray(data)) throw new TypeError('Data harus berupa array');
  const total = data.length;
  const baik = data.filter(b => b.status === 'Baik').length;
  const rataTerisi = total ? Math.round(data.reduce((s, b) => s + b.terisi, 0) / total) : 0;
  return { total, baik, perluCek: total - baik, rataTerisi };
}

export function saring(data, { kata = '', status = 'Semua' } = {}) {
  const cari = kata.trim().toLowerCase();
  return data.filter(b => {
    const cocokNama = !cari || `${b.nama} ${b.wilayah}`.toLowerCase().includes(cari);
    const cocokStatus = status === 'Semua' || b.status === status;
    return cocokNama && cocokStatus;
  });
}

