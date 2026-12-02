// pages/login.js - login khusus pengelola portal
import { mintaApi } from '../api.js';

const form = document.querySelector('#form-login');
const status = document.querySelector('#status-form');
const emailInput = document.querySelector('#email');
const passwordInput = document.querySelector('#password');
const tombolLihat = document.querySelector('#lihat-password');
const tombolMasuk = document.querySelector('#tombol-masuk');

const sesiSiap = mintaApi('api/sesi.php')
  .then(sesi => {
    if (sesi.masuk && sesi.role === 'admin') {
      location.replace('admin/laporan.html');
    }
    return sesi.token_csrf;
  })
  .catch(galat => {
    console.error(galat);
    tampilkanPesan(
      'Layanan login belum dapat dihubungi. Coba muat ulang halaman.',
      'gagal'
    );
    throw galat;
  });

function tampilkanPesan(teks, jenis) {
  status.textContent = teks;
  status.className = `status-login ${jenis}`;
}

tombolLihat.addEventListener('click', () => {
  const tampil = passwordInput.type === 'password';
  passwordInput.type = tampil ? 'text' : 'password';
  tombolLihat.textContent = tampil ? 'Sembunyikan' : 'Lihat';
  tombolLihat.setAttribute('aria-pressed', String(tampil));
  tombolLihat.setAttribute(
    'aria-label',
    tampil ? 'Sembunyikan password' : 'Tampilkan password'
  );
});

form.addEventListener('submit', async acara => {
  acara.preventDefault();
  document.querySelector('#error-email').textContent = '';
  document.querySelector('#error-password').textContent = '';
  emailInput.removeAttribute('aria-invalid');
  passwordInput.removeAttribute('aria-invalid');
  status.className = 'status-login';

  if (!emailInput.validity.valid) {
    emailInput.setAttribute('aria-invalid', 'true');
    document.querySelector('#error-email').textContent =
      'Masukkan alamat email yang valid.';
    emailInput.focus();
    return;
  }
  if (!passwordInput.value) {
    passwordInput.setAttribute('aria-invalid', 'true');
    document.querySelector('#error-password').textContent =
      'Password wajib diisi.';
    passwordInput.focus();
    return;
  }

  tombolMasuk.disabled = true;
  tombolMasuk.classList.add('memuat');
  tombolMasuk.querySelector('span').textContent = 'Memeriksa akun...';
  try {
    const tokenCsrf = await sesiSiap;
    await mintaApi('api/login.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': tokenCsrf },
      body: JSON.stringify({
        email: emailInput.value.trim(),
        password: passwordInput.value
      })
    });
    tampilkanPesan('Berhasil masuk. Mengalihkan ke manajemen laporan...', 'berhasil');
    tombolMasuk.querySelector('span').textContent = 'Berhasil masuk';
    setTimeout(() => location.replace('admin/laporan.html'), 700);
  } catch (galat) {
    const pesan = galat.status === 401
      ? 'Email atau password salah.'
      : galat.status >= 500 || !galat.status
        ? 'Kesalahan server. Coba lagi nanti.'
        : galat.message;
    tampilkanPesan(pesan, 'gagal');
    passwordInput.value = '';
    passwordInput.focus();
    tombolMasuk.disabled = false;
    tombolMasuk.classList.remove('memuat');
    tombolMasuk.querySelector('span').textContent = 'Masuk ke dashboard';
  }
});
