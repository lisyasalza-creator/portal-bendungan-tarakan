// layout.js - dipakai semua halaman: tema + penanda menu aktif
import { ambilTema, simpanTema } from './storage.js';

document.documentElement.dataset.theme = ambilTema();

const tombol = document.querySelector('#tombol-tema');
tombol?.addEventListener('click', () => {
  const baru = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = baru;
  simpanTema(baru);
});

const halaman = location.pathname.split('/').pop() || 'index.html';
const halamanNavigasi = {
  'detail-bendungan.html': 'bendungan.html',
  'lapor.html': 'pengaduan.html'
}[halaman] ?? halaman;
document.querySelectorAll('header nav a').forEach(a => {
  if (a.getAttribute('href') === halamanNavigasi) a.setAttribute('aria-current', 'page');
});
