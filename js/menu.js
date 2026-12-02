// menu.js - menu navigasi untuk layar kecil
const tombolMenu = document.querySelector('#tombol-menu');
const navigasi = document.querySelector('#navigasi-utama');

if (tombolMenu && navigasi) {
  function aturMenu(terbuka) {
    tombolMenu.setAttribute('aria-expanded', String(terbuka));
    tombolMenu.setAttribute(
      'aria-label',
      terbuka ? 'Tutup menu' : 'Buka menu'
    );
    tombolMenu.textContent = terbuka ? '✕' : '☰';
    navigasi.dataset.terbuka = String(terbuka);
  }

  tombolMenu.addEventListener('click', () => {
    const terbuka = tombolMenu.getAttribute('aria-expanded') === 'true';
    aturMenu(!terbuka);
  });

  navigasi.addEventListener('click', acara => {
    if (acara.target.closest('a')) aturMenu(false);
  });

  document.addEventListener('keydown', acara => {
    if (acara.key === 'Escape') aturMenu(false);
  });
}
