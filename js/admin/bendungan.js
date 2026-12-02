// admin/bendungan.js - daftar dan operasi tambah, ubah, hapus bendungan
import './layout.js';
import { mintaApi } from '../api.js';
import { el } from '../helper.js';
import {
  siapkanKesalahanField,
  tampilkanKesalahanBidang
} from '../form-errors.js';

const tbody = document.querySelector('#baris-bendungan');
const bagianForm = document.querySelector('#bagian-form-bendungan');
const form = document.querySelector('#form-bendungan');
const status = document.querySelector('#status-bendungan');
const fieldErrors = [...form.querySelectorAll(
  'input:not([type="hidden"]):not([type="checkbox"]), select'
)].map(field => siapkanKesalahanField(field));
let daftarBendungan = [];
let peta;
let penanda;

function urlCctvDiizinkan(nilai) {
  const polaRelatif = /^cctv\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
  if (polaRelatif.test(nilai)) return true;
  if (nilai.startsWith('//')) return false;

  try {
    const alamat = new URL(nilai);
    if (alamat.username || alamat.password) return false;
    return alamat.protocol === 'https:'
      || (alamat.protocol === 'http:'
        && alamat.hostname === 'localhost'
        && location.hostname === 'localhost');
  } catch {
    return false;
  }
}

function beriNilai(id, nilai) {
  document.querySelector(`#${id}`).value = nilai ?? '';
}

function muatDaftar() {
  status.classList.add('admin-loading');
  status.textContent = 'Memuat data bendungan...';
  tbody.replaceChildren(...Array.from({ length: 4 }, () =>
    el('tr', { 'aria-hidden': 'true' },
      ...Array.from({ length: 6 }, () =>
        el('td', {}, el('span', { class: 'skeleton-line sedang' }))
      )
    )
  ));
  return mintaApi('api/admin/bendungan-crud.php')
    .then(hasil => {
      daftarBendungan = hasil.data;
      tbody.replaceChildren(...daftarBendungan.map(bendungan => {
        const baris = el('tr', {},
          el('td', {}, bendungan.nama),
          el('td', {}, bendungan.wilayah),
          el('td', {}, bendungan.tipe),
          el('td', {}, `${Number(bendungan.volume_tampungan).toLocaleString('id-ID')} / ${Number(bendungan.volume_maks).toLocaleString('id-ID')} m³`),
          el('td', {}, el('span', {
            class: `badge-status badge-${bendungan.status === 'Baik' ? 'baik' : 'perlu-cek'}`
          }, bendungan.status)),
          el('td', {},
            el('button', {
              type: 'button',
              class: 'admin-tombol sekunder',
              'data-ubah-id': bendungan.id
            }, 'Ubah'),
            ' ',
            el('button', {
              type: 'button',
              class: 'admin-tombol bahaya',
              'data-hapus-id': bendungan.id
            }, 'Hapus')
          )
        );
        return baris;
      }));
      status.classList.remove('admin-loading');
      status.textContent = daftarBendungan.length
        ? `${daftarBendungan.length} bendungan ditemukan.`
        : 'Belum ada data bendungan.';
    })
    .catch(galat => {
      status.classList.remove('admin-loading');
      status.textContent = galat.message;
      window.tampilkanToast(galat.message, 'gagal');
    });
}

function siapkanPeta() {
  if (peta) {
    requestAnimationFrame(() => peta.invalidateSize());
    return;
  }
  peta = L.map('peta-pilih-koordinat').setView([3.31, 117.61], 11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(peta);
  peta.on('click', acara => {
    const { lat, lng } = acara.latlng;
    beriNilai('latitude', lat.toFixed(7));
    beriNilai('longitude', lng.toFixed(7));
    if (penanda) penanda.setLatLng(acara.latlng);
    else penanda = L.marker(acara.latlng).addTo(peta);
  });
  requestAnimationFrame(() => peta.invalidateSize());
}

function bukaForm(bendungan = null) {
  form.reset();
  fieldErrors.forEach(({ field }) => field.setCustomValidity(''));
  tampilkanKesalahanBidang(fieldErrors.map(entry => ({
    ...entry,
    message: ''
  })));
  beriNilai('bendungan-id', bendungan?.id ?? '');
  document.querySelector('#judul-form-bendungan').textContent =
    bendungan ? 'Ubah bendungan' : 'Tambah bendungan';
  beriNilai('nama-bendungan', bendungan?.nama);
  beriNilai('wilayah-bendungan', bendungan?.wilayah);
  beriNilai('tipe-bendungan', bendungan?.tipe ?? 'Bendungan');
  beriNilai('status-bendungan-form', bendungan?.status ?? 'Baik');
  beriNilai('kapasitas', bendungan?.kapasitas);
  beriNilai('volume-maks', bendungan?.volume_maks);
  beriNilai('volume-tampungan', bendungan?.volume_tampungan);
  beriNilai('tinggi-muka-air', bendungan?.tinggi_muka_air);
  beriNilai('kekeruhan', bendungan?.kekeruhan);
  beriNilai('ph-bendungan', bendungan?.ph);
  beriNilai('latitude', bendungan?.latitude);
  beriNilai('longitude', bendungan?.longitude);
  beriNilai('cctv-url', bendungan?.cctv_url);
  beriNilai('cctv-tipe', bendungan?.cctv_tipe);
  document.querySelector('#cctv-publik').checked =
    Number(bendungan?.cctv_publik ?? 0) === 1;
  bagianForm.hidden = false;
  siapkanPeta();
  if (bendungan) {
    const titik = [Number(bendungan.latitude), Number(bendungan.longitude)];
    peta.setView(titik, 14);
    if (penanda) penanda.setLatLng(titik);
    else penanda = L.marker(titik).addTo(peta);
  } else {
    peta.setView([3.31, 117.61], 11);
    if (penanda) {
      peta.removeLayer(penanda);
      penanda = null;
    }
  }
  document.querySelector('#nama-bendungan').focus();
  requestAnimationFrame(() => peta.invalidateSize());
}

document.querySelector('#bendungan-baru').addEventListener('click', () => bukaForm());
document.querySelector('#batal-bendungan').addEventListener('click', () => {
  bagianForm.hidden = true;
});

tbody.addEventListener('click', async acara => {
  const tombolUbah = acara.target.closest('[data-ubah-id]');
  if (tombolUbah) {
    const bendungan = daftarBendungan.find(
      item => Number(item.id) === Number(tombolUbah.dataset.ubahId)
    );
    if (bendungan) bukaForm(bendungan);
    return;
  }
  const tombolHapus = acara.target.closest('[data-hapus-id]');
  if (!tombolHapus) return;
  const bendungan = daftarBendungan.find(
    item => Number(item.id) === Number(tombolHapus.dataset.hapusId)
  );
  if (!bendungan || !confirm(`Hapus bendungan "${bendungan.nama}"?`)) return;
  tombolHapus.disabled = true;
  try {
    await mintaApi('api/admin/bendungan-crud.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': window.tokenCsrfAdmin },
      body: JSON.stringify({ aksi: 'hapus', id: bendungan.id })
    });
    window.tampilkanToast('Data bendungan berhasil dihapus.');
    await muatDaftar();
  } catch (galat) {
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombolHapus.disabled = false;
  }
});

form.addEventListener('submit', async acara => {
  acara.preventDefault();
  fieldErrors.forEach(({ field }) => field.setCustomValidity(''));

  const volumeInput = document.querySelector('#volume-tampungan');
  const volumeMaksInput = document.querySelector('#volume-maks');
  const volume = Number(volumeInput.value);
  const volumeMaks = Number(volumeMaksInput.value);
  if (volumeInput.value && volumeMaksInput.value && volume > volumeMaks) {
    volumeInput.setCustomValidity(
      'Volume tampungan tidak boleh melebihi volume maksimum.'
    );
  }

  const cctvUrl = document.querySelector('#cctv-url');
  const cctvTipe = document.querySelector('#cctv-tipe');
  const cctvPublik = document.querySelector('#cctv-publik');
  if (cctvUrl.value && !cctvTipe.value) {
    cctvTipe.setCustomValidity('Pilih jenis tampilan CCTV.');
  } else if (!cctvUrl.value && cctvTipe.value) {
    cctvTipe.setCustomValidity('Kosongkan jenis CCTV jika URL tidak diisi.');
  }
  if (cctvUrl.value && !urlCctvDiizinkan(cctvUrl.value.trim())) {
    cctvUrl.setCustomValidity(
      'Gunakan URL HTTPS, URL HTTP localhost, atau path relatif cctv/.'
    );
  }

  const errors = fieldErrors.map(entry => ({
    ...entry,
    message: entry.field.validity.valid
      ? ''
      : entry.field.validationMessage
  }));
  if (tampilkanKesalahanBidang(errors)) {
    return;
  }

  const id = document.querySelector('#bendungan-id').value;
  const data = {
    aksi: id ? 'ubah' : 'tambah',
    id: id ? Number(id) : undefined,
    nama: document.querySelector('#nama-bendungan').value.trim(),
    wilayah: document.querySelector('#wilayah-bendungan').value.trim(),
    tipe: document.querySelector('#tipe-bendungan').value,
    status: document.querySelector('#status-bendungan-form').value,
    kapasitas: Number(document.querySelector('#kapasitas').value),
    volume_maks: volumeMaks,
    volume_tampungan: volume,
    tinggi_muka_air: Number(document.querySelector('#tinggi-muka-air').value),
    kekeruhan: Number(document.querySelector('#kekeruhan').value),
    ph: Number(document.querySelector('#ph-bendungan').value),
    latitude: Number(document.querySelector('#latitude').value),
    longitude: Number(document.querySelector('#longitude').value),
    cctv_url: document.querySelector('#cctv-url').value.trim(),
    cctv_tipe: document.querySelector('#cctv-tipe').value,
    cctv_publik: document.querySelector('#cctv-publik').checked
  };
  const tombol = document.querySelector('#simpan-bendungan');
  tombol.disabled = true;
  try {
    const hasil = await mintaApi('api/admin/bendungan-crud.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': window.tokenCsrfAdmin },
      body: JSON.stringify(data)
    });
    window.tampilkanToast(hasil.pesan);
    bagianForm.hidden = true;
    await muatDaftar();
  } catch (galat) {
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombol.disabled = false;
  }
});

await muatDaftar();
