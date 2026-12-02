// pages/bendungan.js - cari, filter, limit, detail
import '../layout.js';
import '../menu.js';
import { ambilBendungan } from '../api.js';
import { saring } from '../helper.js';
import { kartuBendungan, pesanKosong } from '../ui.js';
import { ambilLimit, simpanLimit } from '../storage.js';

const daftar = document.querySelector('#daftar-bendungan');
const info = document.querySelector('#info-hasil');
const inputCari = document.querySelector('#input-cari');
const pilihLimit = document.querySelector('#pilih-limit');
const tombolFilter = document.querySelectorAll('[data-filter]');
let semua = [];
const state = {
  kata: new URLSearchParams(location.search).get('cari') ?? '',
  status: 'Semua',
  limit: ambilLimit()
};

function render() {
  const hasil = saring(semua, state);
  const tampil = hasil.slice(0, state.limit);
  daftar.replaceChildren(...(tampil.length ? tampil.map(kartuBendungan) : [pesanKosong('Tidak ada bendungan yang cocok. Coba kata kunci lain.')]));
  info.textContent = `Menampilkan ${tampil.length} dari ${hasil.length} data`;
}

inputCari.addEventListener('input', () => { state.kata = inputCari.value; render(); });

tombolFilter.forEach(btn => btn.addEventListener('click', () => {
  state.status = btn.dataset.filter;
  tombolFilter.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  render();
}));

pilihLimit.addEventListener('change', () => {
  state.limit = Number(pilihLimit.value);
  simpanLimit(state.limit);
  render();
});

try {
  const { data, sumber } = await ambilBendungan();
  semua = data;
  inputCari.value = state.kata;
  pilihLimit.value = String(state.limit);
  render();
  info.classList.remove('memuat');
} catch (err) {
  console.error(err);
  info.classList.remove('memuat');
  info.textContent = 'Data gagal dimuat. Coba muat ulang halaman.';
}
