// pages/beranda.js
import '../layout.js';
import '../menu.js';
import { ambilBendungan } from '../api.js';
import { hitungRingkasan, saring, el } from '../helper.js';
import { kartuBendungan } from '../ui.js';

const kotakRingkasan = document.querySelector('#ringkasan');
const kotakPerhatian = document.querySelector('#daftar-perhatian');

function angka(nilai, label) {
  return el('div', { class: 'angka' }, el('strong', {}, nilai), el('span', {}, label));
}

try {
  const { data } = await ambilBendungan();
  const r = hitungRingkasan(data);
  kotakRingkasan.replaceChildren(
    angka(r.total, 'Titik pantau'),
    angka(r.baik, 'Kondisi baik'),
    angka(r.perluCek, 'Perlu dicek'),
    angka(`${r.rataTerisi}%`, 'Rata-rata terisi')
  );
  const perhatian = saring(data, { status: 'Perlu Cek' });
  kotakPerhatian.replaceChildren(...(perhatian.length
    ? perhatian.map(kartuBendungan)
    : [el('p', { class: 'kosong' }, 'Semua bendungan dalam kondisi baik.')]));
  kotakRingkasan.classList.remove('memuat');
} catch (err) {
  console.error(err);
  kotakRingkasan.classList.remove('memuat');
  kotakRingkasan.replaceChildren(el('p', { class: 'kosong' }, 'Data belum bisa dimuat. Coba muat ulang halaman.'));
  kotakPerhatian.replaceChildren(
    el('p', { class: 'kosong' }, 'Daftar bendungan belum bisa dimuat.')
  );
}
