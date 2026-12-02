// admin/layout.js - sesi, sidebar, topbar, tema, dan notifikasi bersama
import { mintaApi } from '../api.js';

const halamanLogin = '../login.html';
const sidebar = document.querySelector('#sidebar-admin');
const tombolMenu = document.querySelector('#buka-sidebar');
const overlaySidebar = document.querySelector('#overlay-sidebar');
const tombolProfil = document.querySelector('#profil-toggle');
const menuProfil = document.querySelector('#menu-profil');
const tombolKeluar = document.querySelector('#keluar-admin');
const inputCari = document.querySelector('#pencarian-cepat');
const tombolTema = document.querySelector('#tema-toggle');
let tokenCsrf;
let jedaToast;

function bacaPreferensi(kunci, nilaiAwal = null) {
  try {
    return localStorage.getItem(kunci) ?? nilaiAwal;
  } catch (galat) {
    console.warn('Preferensi lokal tidak dapat dibaca.', galat);
    return nilaiAwal;
  }
}

function tampilkanToast(teks, jenis = 'sukses') {
  const toast = document.querySelector('#toast-admin');
  if (!toast) return;
  toast.textContent = teks;
  toast.className = `admin-toast ${jenis}`;
  toast.hidden = false;
  clearTimeout(jedaToast);
  jedaToast = setTimeout(() => {
    toast.hidden = true;
  }, 4500);
}

window.tampilkanToast = tampilkanToast;
document.querySelector('#judul-topbar').textContent =
  document.body.dataset.judul ?? 'Admin';

const temaAwal = bacaPreferensi('tema', 'light');
document.documentElement.dataset.theme = temaAwal;
tombolTema.addEventListener('click', () => {
  const temaBaru = document.documentElement.dataset.theme === 'dark'
    ? 'light'
    : 'dark';
  document.documentElement.dataset.theme = temaBaru;
  try {
    localStorage.setItem('tema', temaBaru);
  } catch (galat) {
    console.warn('Preferensi tema tidak dapat disimpan.', galat);
  }
});

function aturDrawer(terbuka) {
  document.body.classList.toggle('drawer-terbuka', terbuka);
  tombolMenu.setAttribute('aria-expanded', String(terbuka));
  tombolMenu.setAttribute(
    'aria-label',
    terbuka ? 'Tutup navigasi' : 'Buka navigasi'
  );
  tombolMenu.textContent = terbuka ? '✕' : '☰';
  overlaySidebar.hidden = !terbuka;
}

tombolMenu.addEventListener('click', () => {
  aturDrawer(tombolMenu.getAttribute('aria-expanded') !== 'true');
});
overlaySidebar.addEventListener('click', () => aturDrawer(false));
sidebar.querySelectorAll('a').forEach(tautan => {
  tautan.addEventListener('click', () => aturDrawer(false));
});

document.querySelector('#ciutkan-sidebar').addEventListener('click', acara => {
  const ciut = document.body.classList.toggle('sidebar-ramping');
  acara.currentTarget.setAttribute('aria-expanded', String(!ciut));
  acara.currentTarget.setAttribute(
    'aria-label',
    ciut ? 'Lebarkan sidebar' : 'Ciutkan sidebar'
  );
  try {
    localStorage.setItem('admin-sidebar-ciut', String(ciut));
  } catch (galat) {
    console.warn('Preferensi sidebar tidak dapat disimpan.', galat);
  }
});

if (bacaPreferensi('admin-sidebar-ciut') === 'true') {
  document.body.classList.add('sidebar-ramping');
  document.querySelector('#ciutkan-sidebar').setAttribute('aria-expanded', 'false');
}

document.addEventListener('keydown', acara => {
  if (acara.key === 'Escape') {
    aturDrawer(false);
    menuProfil.hidden = true;
    tombolProfil.setAttribute('aria-expanded', 'false');
  }
});

tombolProfil.addEventListener('click', () => {
  menuProfil.hidden = !menuProfil.hidden;
  tombolProfil.setAttribute('aria-expanded', String(!menuProfil.hidden));
});
document.addEventListener('click', acara => {
  if (!acara.target.closest('.profil-wrap')) {
    menuProfil.hidden = true;
    tombolProfil.setAttribute('aria-expanded', 'false');
  }
});

inputCari.addEventListener('keydown', acara => {
  if (acara.key !== 'Enter' || !inputCari.value.trim()) return;
  const target = new URL('laporan.html', location.href);
  target.searchParams.set('q', inputCari.value.trim());
  location.href = target.href;
});

tombolKeluar.addEventListener('click', async () => {
  tombolKeluar.disabled = true;
  try {
    await mintaApi('api/logout.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': tokenCsrf },
      body: JSON.stringify({})
    });
    location.replace(halamanLogin);
  } catch (galat) {
    tampilkanToast(galat.message, 'gagal');
    tombolKeluar.disabled = false;
  }
});

document.querySelector('#notifikasi-baru').addEventListener('click', () => {
  location.href = 'laporan.html?status=Baru';
});

try {
  const sesi = await mintaApi('api/sesi.php');
  if (!sesi.masuk) {
    location.replace(halamanLogin);
  } else {
    tokenCsrf = sesi.token_csrf;
    window.tokenCsrfAdmin = tokenCsrf;
    const admin = sesi.admin;
    const nama = admin.nama ?? 'Admin';
    document.querySelector('#nama-admin').textContent = nama;
    document.querySelector('#email-admin').textContent = admin.email;
    document.querySelector('#avatar-admin').textContent =
      nama.trim().charAt(0).toUpperCase() || 'A';
    document.querySelector('#nama-sapaan')?.replaceChildren(nama);

    const tanggal = document.querySelector('#tanggal-hari-ini');
    if (tanggal) {
      tanggal.textContent = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    }

    try {
      const notifikasi = await mintaApi(
        'api/admin/statistik.php?notifikasi=1'
      );
      const jumlahBaru = Number(notifikasi.baru);
      const badge = document.querySelector('#jumlah-baru');
      badge.textContent = jumlahBaru > 99 ? '99+' : String(jumlahBaru);
      badge.hidden = jumlahBaru === 0;
    } catch (galatStatistik) {
      console.error(galatStatistik);
    }
  }
} catch (galat) {
  if (galat.status === 401) {
    location.replace(halamanLogin);
  } else {
    console.error(galat);
    tampilkanToast('Sesi admin tidak dapat diperiksa. Coba muat ulang.', 'gagal');
  }
}
