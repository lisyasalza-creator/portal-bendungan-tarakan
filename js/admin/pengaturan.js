// admin/pengaturan.js - perbarui profil admin dan password
import './layout.js';
import { mintaApi } from '../api.js';
import {
  siapkanKesalahanField,
  tampilkanKesalahanBidang
} from '../form-errors.js';

const form = document.querySelector('#form-pengaturan');
const status = document.querySelector('#status-pengaturan');
const nama = document.querySelector('#nama-profil');
const email = document.querySelector('#email-profil');
const fieldErrors = [...form.querySelectorAll('input')].map(
  field => siapkanKesalahanField(field)
);

nama.value = document.querySelector('#nama-admin').textContent;
email.value = document.querySelector('#email-admin').textContent;

form.addEventListener('submit', async acara => {
  acara.preventDefault();
  fieldErrors.forEach(({ field }) => field.setCustomValidity(''));
  if (tampilkanKesalahanBidang(fieldErrors.map(entry => ({
    ...entry,
    message: entry.field.validity.valid ? '' : entry.field.validationMessage
  })))) return;

  const tombol = document.querySelector('#simpan-profil');
  tombol.disabled = true;
  status.textContent = 'Menyimpan perubahan...';
  try {
    const hasil = await mintaApi('api/admin/ganti-password.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': window.tokenCsrfAdmin },
      body: JSON.stringify({
        nama: nama.value.trim(),
        email: email.value.trim(),
        password_lama: document.querySelector('#password-lama').value,
        password_baru: document.querySelector('#password-baru').value
      })
    });
    document.querySelector('#nama-admin').textContent = nama.value.trim();
    document.querySelector('#avatar-admin').textContent =
      nama.value.trim().charAt(0).toUpperCase();
    document.querySelector('#email-admin').textContent = email.value.trim();
    document.querySelector('#password-lama').value = '';
    document.querySelector('#password-baru').value = '';
    tampilkanKesalahanBidang(fieldErrors.map(entry => ({
      ...entry,
      message: ''
    })));
    status.textContent = hasil.pesan;
    window.tampilkanToast(hasil.pesan);
  } catch (galat) {
    status.textContent = galat.message;
    if (galat.field) {
      const fieldError = fieldErrors.find(
        entry => entry.field.id === galat.field.replace('_', '-')
      );
      if (fieldError) {
        tampilkanKesalahanBidang([{
          ...fieldError,
          message: galat.message
        }]);
      }
    }
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombol.disabled = false;
  }
});
