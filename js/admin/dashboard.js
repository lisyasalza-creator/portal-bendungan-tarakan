import './layout.js';
import { mintaApi } from '../api.js';
import { el } from '../helper.js';

const kartuStatistik = document.querySelector('#kartu-statistik');
const statusDashboard = document.querySelector('#status-dashboard');

const kelasStatusLaporan = {
  Baru: 'badge-baru',
  Diproses: 'badge-diproses',
  Selesai: 'badge-selesai'
};

const kelasStatusBendungan = {
  Baik: 'badge-baik',
  'Perlu Cek': 'badge-perlu-cek'
};

function buatKartu(judul, nilai, keterangan = '') {
  return el(
    'article',
    { class: 'stat-kartu' },
    el('p', { class: 'stat-label' }, judul),
    el('strong', {}, Number(nilai).toLocaleString('id-ID')),
    keterangan ? el('p', { class: 'stat-keterangan' }, keterangan) : null
  );
}

function tampilkanKartu(data) {
  const ringkasan = data.ringkasan;
  const laporanAktif = Number(ringkasan.baru) + Number(ringkasan.diproses);
  const kartu = [
    buatKartu('Total Laporan', ringkasan.total),
    buatKartu('Perlu Diproses', laporanAktif, 'Baru + Diproses'),
    buatKartu('Laporan Selesai', ringkasan.selesai),
    buatKartu(
      'Bendungan Perlu Cek',
      ringkasan.bendungan_perlu_cek,
      'dari 4 titik pantau'
    )
  ];
  kartuStatistik.replaceChildren(...kartu);
}

function tampilkanTerbaru(data) {
  const tbody = document.querySelector('#laporan-terbaru');
  if (data.length === 0) {
    tbody.replaceChildren(
      el('tr', {}, el('td', { colspan: '5' }, 'Belum ada laporan masuk.'))
    );
    return;
  }

  tbody.replaceChildren(...data.map(item => {
    const kelasStatus = kelasStatusLaporan[item.status] ?? '';
    return el(
      'tr',
      {},
      el('td', {}, item.kode_tiket),
      el('td', { class: 'wrap' }, item.bendungan),
      el('td', { class: 'wrap' }, item.jenis),
      el(
        'td',
        {},
        el(
          'span',
          { class: `badge-status ${kelasStatus}`.trim() },
          item.status
        )
      ),
      el(
        'td',
        {},
        el(
          'a',
          { href: `laporan.html?id=${encodeURIComponent(item.id)}` },
          'Kelola'
        )
      )
    );
  }));
}

function tampilkanKondisiBendungan(data) {
  const daftar = document.querySelector('#daftar-kondisi-bendungan');
  if (data.length === 0) {
    daftar.replaceChildren(
      el('li', { class: 'kosong-admin' }, 'Data bendungan belum tersedia.')
    );
    return;
  }

  daftar.replaceChildren(...data.map(item => {
    const kelasStatus = kelasStatusBendungan[item.status] ?? '';
    return el(
      'li',
      {},
      el(
        'span',
        { class: 'nama-kondisi-bendungan' },
        el('strong', {}, item.nama),
        el('small', {}, item.wilayah)
      ),
      el(
        'span',
        { class: `badge-status ${kelasStatus}`.trim() },
        item.status
      )
    );
  }));
}

try {
  const data = await mintaApi('api/admin/statistik.php');
  tampilkanKartu(data);
  tampilkanTerbaru(data.terbaru);
  tampilkanKondisiBendungan(data.bendungan);
  statusDashboard.hidden = true;
  statusDashboard.textContent = '';
} catch (galat) {
  statusDashboard.textContent = galat.message;
  window.tampilkanToast(galat.message, 'gagal');
}
