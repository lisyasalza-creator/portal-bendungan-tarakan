import '../layout.js';
import '../menu.js';
import { ambilBendungan, ambilTokenCsrf, mintaApi } from '../api.js';
import { jarakKilometer } from '../util.js';
import { el } from '../helper.js';
import { validasiLaporanPublik } from '../validasi.js';
import {
  siapkanKesalahanField,
  tampilkanKesalahanBidang
} from '../form-errors.js';

const form = document.querySelector('#form-laporan');
const pilihBendungan = document.querySelector('#pilih-bendungan');
const statusLokasi = document.querySelector('#status-lokasi');
const bendunganTerdekat = document.querySelector('#bendungan-terdekat');
const tombolLokasi = document.querySelector('#gunakan-lokasi');
const tombolKirim = document.querySelector('#kirim-laporan');
const statusForm = document.querySelector('#status-form');
const sukses = document.querySelector('#pesan-sukses');
const waktuInput = document.querySelector('#waktu-kejadian');
const keterangan = document.querySelector('#keterangan');
const emailPelaporInput = document.querySelector('#email-pelapor');
const hitungKeterangan = document.querySelector('#hitung-keterangan');
const errorLokasi = siapkanKesalahanField(
  tombolLokasi,
  document.querySelector('#error-lokasi')
);
const errorBendungan = siapkanKesalahanField(
  pilihBendungan,
  document.querySelector('#error-bendungan')
);
const errorJenis = siapkanKesalahanField(
  form.querySelector('input[name="jenis"]'),
  document.querySelector('#error-jenis')
);
const errorWaktu = siapkanKesalahanField(
  waktuInput,
  document.querySelector('#error-waktu')
);
const errorKeterangan = siapkanKesalahanField(
  keterangan,
  document.querySelector('#error-keterangan')
);
const errorEmail = siapkanKesalahanField(
  emailPelaporInput,
  document.querySelector('#error-email')
);
const parameter = new URLSearchParams(location.search);
const idAwal = parameter.get('bendungan');
const posisiAwal = [3.31, 117.61];
let bendungan = [];
let peta;
let pinLokasi;
let koordinat = null;
let tokenCsrf;
let kirimSedangBerjalan = false;

function waktuLokal() {
  const sekarang = new Date();
  const zona = sekarang.getTimezoneOffset() * 60000;
  return new Date(sekarang.getTime() - zona).toISOString().slice(0, 16);
}

function aturKoordinat(lat, lon, perbaruiPin = true) {
  koordinat = { latitude: lat, longitude: lon };
  if (perbaruiPin) {
    if (pinLokasi) pinLokasi.setLatLng([lat, lon]);
    else {
      pinLokasi = L.marker([lat, lon], { draggable: true }).addTo(peta);
      pinLokasi.on('dragend', () => {
        const posisi = pinLokasi.getLatLng();
        aturKoordinat(posisi.lat, posisi.lng, false);
      });
    }
  }
  statusLokasi.textContent =
    `Lokasi dipilih: ${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  tampilkanKesalahanBidang([{ ...errorLokasi, message: '' }]);
  cariBendunganTerdekat();
}

function cariBendunganTerdekat() {
  if (!koordinat || bendungan.length === 0) return;
  const urut = bendungan.map(item => ({
    item,
    jarak: jarakKilometer(
      koordinat.latitude,
      koordinat.longitude,
      item.latitude,
      item.longitude
    )
  })).sort((a, b) => a.jarak - b.jarak);
  const terdekat = urut[0];
  bendunganTerdekat.textContent =
    `Bendungan terdekat: ${terdekat.item.nama} (± ${terdekat.jarak.toFixed(2)} km)`;
  pilihBendungan.value = String(terdekat.item.id);
  tampilkanKesalahanBidang([{ ...errorBendungan, message: '' }]);
}

function siapkanPeta() {
  peta = L.map('peta-laporan').setView(posisiAwal, 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(peta);

  bendungan.forEach(item => {
    L.marker([item.latitude, item.longitude])
      .addTo(peta)
      .bindPopup(el('span', {}, item.nama));
  });
  peta.on('click', acara => {
    aturKoordinat(acara.latlng.lat, acara.latlng.lng);
  });

  const bendunganPilihan = bendungan.find(
    item => String(item.id) === idAwal
  );
  if (bendunganPilihan) {
    peta.setView(
      [bendunganPilihan.latitude, bendunganPilihan.longitude],
      14
    );
    aturKoordinat(
      bendunganPilihan.latitude,
      bendunganPilihan.longitude
    );
  }
}

async function siapkanHalaman() {
  const hasil = await ambilBendungan();
  bendungan = hasil.data;
  pilihBendungan.replaceChildren(
    el('option', { value: '' }, 'Pilih bendungan / embung')
  );
  bendungan.forEach(item => {
    pilihBendungan.append(
      el('option', { value: item.id }, item.nama)
    );
  });
  tokenCsrf = await ambilTokenCsrf();
  waktuInput.value = waktuLokal();
  siapkanPeta();
}

tombolLokasi.addEventListener('click', () => {
  if (!navigator.geolocation) {
    statusLokasi.textContent = 'Browser ini tidak mendukung lokasi otomatis.';
    return;
  }
  statusLokasi.textContent = 'Sedang mencari lokasi...';
  navigator.geolocation.getCurrentPosition(
    posisi => {
      const { latitude, longitude } = posisi.coords;
      peta.setView([latitude, longitude], 15);
      aturKoordinat(latitude, longitude);
    },
    galat => {
      statusLokasi.textContent = galat.code === 1
        ? 'Izin lokasi ditolak. Klik peta untuk memilih titik.'
        : 'Lokasi tidak tersedia. Klik peta untuk memilih titik.';
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

pilihBendungan.addEventListener('change', () => {
  const dipilih = bendungan.find(
    item => String(item.id) === pilihBendungan.value
  );
  if (dipilih) {
    bendunganTerdekat.textContent += ` · Pilihanmu: ${dipilih.nama}`;
  }
});

keterangan.addEventListener('input', () => {
  hitungKeterangan.textContent = `${keterangan.value.length} / 300 karakter`;
});

form.addEventListener('submit', async acara => {
  acara.preventDefault();
  statusForm.textContent = '';
  emailPelaporInput.value = emailPelaporInput.value.trim();
  const emailTidakValid =
    emailPelaporInput.value !== '' && !emailPelaporInput.validity.valid;

  const jenis = form.querySelector('input[name="jenis"]:checked');
  const dataForm = {
    jenis: jenis?.value ?? '',
    id_bendungan: pilihBendungan.value,
    waktu_kejadian: waktuInput.value,
    keterangan: keterangan.value
  };

  const galat = validasiLaporanPublik(dataForm, koordinat);
  const adaGalat = tampilkanKesalahanBidang([
    { ...errorLokasi, message: galat.lokasi ?? '' },
    { ...errorBendungan, message: galat.bendungan ?? '' },
    { ...errorJenis, message: galat.jenis ?? '' },
    { ...errorWaktu, message: galat.waktu ?? '' },
    { ...errorKeterangan, message: galat.keterangan ?? '' },
    {
      ...errorEmail,
      message: emailTidakValid ? 'Masukkan alamat email yang valid.' : ''
    }
  ]);
  if (adaGalat) {
    return;
  }

  if (kirimSedangBerjalan) return;

  kirimSedangBerjalan = true;
  tombolKirim.disabled = true;
  tombolKirim.textContent = 'Mengirim...';

  try {
    const payload = {
      id_bendungan: Number(pilihBendungan.value),
      jenis: jenis.value,
      keterangan: keterangan.value.trim(),
      nama_pelapor: document.querySelector('#nama-pelapor').value.trim(),
      kontak: document.querySelector('#kontak').value.trim(),
      email_pelapor: emailPelaporInput.value,
      waktu_kejadian: `${waktuInput.value.replace('T', ' ')}:00`,
      latitude: koordinat.latitude,
      longitude: koordinat.longitude
    };
    const hasil = await mintaApi('api/laporan-simpan.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': tokenCsrf },
      body: JSON.stringify(payload)
    });

    form.hidden = true;
    document.querySelector('#kode-tiket').textContent = hasil.kode_tiket;
    sukses.hidden = false;
    statusForm.textContent = '';
  } catch (galatServer) {
    console.error(galatServer);
    statusForm.textContent = galatServer.message;
    tombolKirim.disabled = false;
    tombolKirim.textContent = 'Kirim laporan';
    kirimSedangBerjalan = false;
  }
});

siapkanHalaman().catch(galat => {
  console.error(galat);
  statusForm.textContent =
    'Data bendungan gagal dimuat. Muat ulang halaman sebelum mengirim laporan.';
  tombolKirim.disabled = true;
});