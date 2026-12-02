// admin/riwayat.js - edit data 12 bulan dan pratinjau grafik
import './layout.js';
import { mintaApi } from '../api.js';
import { el } from '../helper.js';
import {
  siapkanKesalahanField,
  tampilkanKesalahanBidang
} from '../form-errors.js';

const namaBulan = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const pilihanBendungan = document.querySelector('#pilih-bendungan');
const inputTahun = document.querySelector('#pilih-tahun');
const tbody = document.querySelector('#baris-riwayat');
const status = document.querySelector('#status-riwayat');
const errorBendungan = siapkanKesalahanField(pilihanBendungan);
const errorTahun = siapkanKesalahanField(inputTahun);
let bendunganAktif;
let grafik;

inputTahun.value = new Date().getFullYear();

function buatBaris(bulan, data = {}) {
  const baris = el('tr', {},
    el('th', { scope: 'row' }, namaBulan[bulan - 1])
  );
  [
    ['volume', data.volume ?? 0, '0'],
    ['tinggi_muka_air', data.tinggi_muka_air ?? 0, '0'],
    ['kekeruhan', data.kekeruhan ?? 0, '0'],
    ['ph', data.ph ?? 7, '0.01']
  ].forEach(([kunci, nilai, step]) => {
    const masukan = el('input', {
      type: 'number',
      min: '0',
      step,
      id: `riwayat-${bulan}-${kunci}`,
      required: '',
      'aria-label': `${namaBulan[bulan - 1]} ${kunci.replace(/_/g, ' ')}`
    });
    if (kunci === 'ph') masukan.max = '14';
    masukan.value = nilai;
    masukan.dataset.bulan = String(bulan);
    masukan.dataset.kolom = kunci;
    masukan.addEventListener('input', perbaruiGrafik);
    const error = siapkanKesalahanField(masukan);
    baris.append(el('td', {}, masukan, error.error));
  });
  return baris;
}

function dataForm() {
  return Array.from({ length: 12 }, (_, indeks) => {
    const bulan = indeks + 1;
    const nilai = { bulan };
    tbody.querySelectorAll(`input[data-bulan="${bulan}"]`).forEach(masukan => {
      nilai[masukan.dataset.kolom] = Number(masukan.value);
    });
    return nilai;
  });
}

function perbaruiGrafik() {
  const baris = dataForm();
  grafik.data.datasets[0].data = baris.map(item => item.volume);
  grafik.data.datasets[1].data = baris.map(item => item.tinggi_muka_air);
  grafik.update();
}

function siapkanGrafik() {
  if (grafik) return;
  grafik = new Chart(document.querySelector('#grafik-riwayat'), {
    type: 'line',
    data: {
      labels: namaBulan.map(nama => nama.slice(0, 3)),
      datasets: [
        {
          label: 'Volume (m³)',
          data: Array(12).fill(0),
          borderColor: '#0c7180',
          backgroundColor: 'rgba(12, 113, 128, 0.12)',
          yAxisID: 'y',
          tension: 0.25
        },
        {
          label: 'Tinggi muka air (m)',
          data: Array(12).fill(0),
          borderColor: '#b56b20',
          yAxisID: 'y1',
          tension: 0.25
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { type: 'linear', position: 'left' },
        y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false } }
      }
    }
  });
}

function kesalahanKriteria() {
  return [
    {
      ...errorBendungan,
      message: pilihanBendungan.validity.valid
        ? ''
        : 'Pilih bendungan terlebih dahulu.'
    },
    {
      ...errorTahun,
      message: inputTahun.validity.valid
        ? ''
        : 'Masukkan tahun antara 2000 dan 2100.'
    }
  ];
}

async function muatRiwayat() {
  const id = Number(pilihanBendungan.value);
  const tahun = Number(inputTahun.value);
  if (tampilkanKesalahanBidang(kesalahanKriteria())) {
    status.textContent = 'Periksa bendungan dan tahun yang dipilih.';
    return;
  }
  bendunganAktif = id;
  status.textContent = 'Memuat data riwayat...';
  try {
    const hasil = await mintaApi(
      `api/riwayat.php?id=${encodeURIComponent(id)}&tahun=${encodeURIComponent(tahun)}`
    );
    const tersimpan = new Map(hasil.data.map(item => [Number(item.bulan), item]));
    tbody.replaceChildren(...namaBulan.map((_, indeks) =>
      buatBaris(indeks + 1, tersimpan.get(indeks + 1))
    ));
    siapkanGrafik();
    perbaruiGrafik();
    status.textContent = `${hasil.data.length} bulan memiliki data tersimpan.`;
  } catch (galat) {
    status.textContent = galat.message;
    window.tampilkanToast(galat.message, 'gagal');
  }
}

document.querySelector('#muat-riwayat').addEventListener('click', muatRiwayat);
pilihanBendungan.addEventListener('change', muatRiwayat);
inputTahun.addEventListener('change', muatRiwayat);

document.querySelector('#simpan-riwayat').addEventListener('click', async acara => {
  const masukan = [...tbody.querySelectorAll('input')];
  const data = dataForm();
  const volumeMaks = Number(
    pilihanBendungan.selectedOptions[0].dataset.volumeMaks
  );
  const errorInput = masukan.map(field => {
    field.setCustomValidity('');
    if (field.dataset.kolom === 'volume'
      && field.value !== ''
      && Number(field.value) > volumeMaks) {
      field.setCustomValidity(
        'Volume tidak boleh melebihi kapasitas maksimum.'
      );
    }
    return {
      field,
      error: document.querySelector(`#error-${field.id}`),
      message: field.validity.valid ? '' : field.validationMessage
    };
  });
  if (tampilkanKesalahanBidang([...kesalahanKriteria(), ...errorInput])) {
    status.textContent = 'Periksa kembali nilai yang ditandai.';
    return;
  }
  bendunganAktif = Number(pilihanBendungan.value);

  const tombol = acara.currentTarget;
  tombol.disabled = true;
  try {
    const hasil = await mintaApi('api/admin/riwayat-simpan.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': window.tokenCsrfAdmin },
      body: JSON.stringify({
        id_bendungan: bendunganAktif,
        tahun: Number(inputTahun.value),
        bulan: data
      })
    });
    status.textContent = hasil.pesan;
    window.tampilkanToast(hasil.pesan);
  } catch (galat) {
    status.textContent = galat.message;
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombol.disabled = false;
  }
});

try {
  const hasil = await mintaApi('api/bendungan.php');
  pilihanBendungan.replaceChildren(
    el('option', { value: '' }, 'Pilih bendungan'),
    ...hasil.data.map(item => el('option', {
      value: item.id,
      'data-volume-maks': item.volume_maks
    }, item.nama))
  );
  if (hasil.data.length) {
    pilihanBendungan.value = String(hasil.data[0].id);
    await muatRiwayat();
  }
} catch (galat) {
  status.textContent = galat.message;
  window.tampilkanToast(galat.message, 'gagal');
}
