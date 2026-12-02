// admin/laporan.js - daftar, filter, detail, dan tindak lanjut laporan
import './layout.js';
import { mintaApi } from '../api.js';
import { el } from '../helper.js';
import { jarakKilometer } from '../util.js';

const tbody = document.querySelector('#baris-laporan');
const statusDaftar = document.querySelector('#status-laporan');
const panelDetail = document.querySelector('#panel-detail');
const overlayDetail = document.querySelector('#overlay-detail');
const statusUrl = new URLSearchParams(location.search).get('status');
const kataUrl = new URLSearchParams(location.search).get('q');
let halaman = 1;
let jumlahHalaman = 1;
let total = 0;
let urut = 'dibuat_pada';
let arah = 'DESC';
let laporanAktif;
let tombolSebelumnya;
let petaDetail;
let jedaCari;

const parameterFilter = new URLSearchParams({
  status: 'Semua',
  jenis: 'Semua',
  bendungan: 'Semua',
  cari: '',
  mulai: '',
  akhir: '',
  batas: '10'
});

function tanggal(nilai) {
  if (!nilai) return '—';
  return new Date(String(nilai).replace(' ', 'T')).toLocaleString('id-ID');
}

function badgeStatus(status) {
  return el('span', {
    class: `badge-status badge-${String(status).toLowerCase()}`
  }, status);
}

function aturStatus(teks, memuat = false) {
  statusDaftar.classList.toggle('admin-loading', memuat);
  statusDaftar.textContent = teks;
}

function tampilkanSkeletonTabel() {
  const baris = Array.from({ length: 5 }, () =>
    el('tr', { 'aria-hidden': 'true' },
      ...Array.from({ length: 5 }, () =>
        el('td', {}, el('span', { class: 'skeleton-line sedang' }))
      )
    )
  );
  tbody.replaceChildren(...baris);
}

function buatBaris(item) {
  const baris = el('tr', {
    tabindex: '0',
    'data-id': item.id,
    'aria-label': `Buka laporan ${item.kode_tiket}`
  },
  el('td', {}, el('button', {
    type: 'button',
    class: 'tautan-tiket',
    'data-buka-id': item.id
  }, item.kode_tiket)),
  el('td', {}, item.bendungan),
  el('td', {}, item.jenis),
  el('td', {}, tanggal(item.waktu_kejadian)),
  el('td', {}, badgeStatus(item.status)));
  return baris;
}

function muatTabel() {
  aturStatus('Memuat daftar laporan...', true);
  tampilkanSkeletonTabel();
  const query = new URLSearchParams(parameterFilter);
  query.set('halaman', String(halaman));
  query.set('urut', urut);
  query.set('arah', arah);
  return mintaApi(`api/admin/laporan.php?${query}`)
    .then(hasil => {
      total = Number(hasil.total);
      jumlahHalaman = Math.max(1, Math.ceil(total / Number(hasil.batas)));
      halaman = Math.min(halaman, jumlahHalaman);
      tbody.replaceChildren(...hasil.data.map(buatBaris));
      document.querySelector('#label-halaman').textContent =
        `Halaman ${halaman} dari ${jumlahHalaman} · ${total} laporan`;
      document.querySelector('#halaman-sebelumnya').disabled = halaman <= 1;
      document.querySelector('#halaman-berikutnya').disabled =
        halaman >= jumlahHalaman;
      aturStatus(total ? '' : 'Belum ada laporan yang sesuai filter.');
    })
    .catch(galat => {
      console.error(galat);
      tbody.replaceChildren();
      aturStatus(galat.message);
      window.tampilkanToast(galat.message, 'gagal');
    });
}

function isiPilihan(pilihan, nilaiAwal, labelAwal, nilaiItem) {
  pilihan.replaceChildren(el('option', { value: nilaiAwal }, labelAwal));
  nilaiItem.forEach(item => {
    const nilai = typeof item === 'object' ? item.id : item;
    const teks = typeof item === 'object' ? item.nama : item;
    pilihan.append(el('option', { value: nilai }, teks));
  });
}

function ambilFilter() {
  parameterFilter.set('status', document.querySelector('#filter-status').value);
  parameterFilter.set('jenis', document.querySelector('#filter-jenis').value);
  parameterFilter.set('bendungan', document.querySelector('#filter-bendungan').value);
  parameterFilter.set('cari', document.querySelector('#cari-laporan').value.trim());
  parameterFilter.set('mulai', document.querySelector('#filter-mulai').value);
  parameterFilter.set('akhir', document.querySelector('#filter-akhir').value);
  halaman = 1;
  muatTabel();
}

function tutupDetail() {
  panelDetail.hidden = true;
  overlayDetail.hidden = true;
  if (petaDetail) {
    petaDetail.remove();
    petaDetail = null;
  }
  tombolSebelumnya?.focus();
}

function tampilkanNilai(dl, label, nilai) {
  dl.append(el('dt', {}, label), el('dd', {}, nilai || '—'));
}

async function tampilkanDetail(id, pemicu) {
  tombolSebelumnya = pemicu;
  try {
    const [hasil, daftarBendungan] = await Promise.all([
      mintaApi(`api/admin/laporan.php?id=${encodeURIComponent(id)}`),
      mintaApi('api/bendungan.php')
    ]);
    const data = hasil.data;
    laporanAktif = data;
    document.querySelector('#judul-detail').textContent = data.kode_tiket;
    const dl = document.querySelector('#isi-detail');
    dl.replaceChildren();
    tampilkanNilai(dl, 'Bendungan', data.bendungan);
    tampilkanNilai(dl, 'Jenis gangguan', data.jenis);
    tampilkanNilai(dl, 'Nama pelapor', data.nama_pelapor);
    tampilkanNilai(dl, 'Kontak', data.kontak);
    tampilkanNilai(dl, 'Email pelapor', data.email_pelapor || 'Tidak diisi');
    tampilkanNilai(dl, 'Waktu kejadian', tanggal(data.waktu_kejadian));
    tampilkanNilai(dl, 'Diterima pada', tanggal(data.dibuat_pada));
    tampilkanNilai(dl, 'Keterangan', data.keterangan);
    document.querySelector('#status-baru').value = data.status;
    document.querySelector('#status-detail').textContent = '';

    const lat = Number(data.latitude);
    const lon = Number(data.longitude);
    const petaEl = document.querySelector('#peta-detail');
    if (petaDetail) {
      petaDetail.remove();
      petaDetail = null;
    }
    petaEl.replaceChildren();
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      petaDetail = L.map(petaEl).setView([lat, lon], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(petaDetail);
      L.marker([lat, lon])
        .addTo(petaDetail)
        .bindPopup(el('span', {}, data.kode_tiket))
        .openPopup();
      const terdekat = daftarBendungan.data
        .map(bendungan => ({
          nama: bendungan.nama,
          jarak: jarakKilometer(
            lat, lon, Number(bendungan.latitude), Number(bendungan.longitude)
          )
        }))
        .sort((a, b) => a.jarak - b.jarak)[0];
      document.querySelector('#jarak-bendungan').textContent = terdekat
        ? `Bendungan terdekat: ${terdekat.nama} (${terdekat.jarak.toFixed(2)} km).`
        : 'Tidak ada koordinat bendungan untuk dibandingkan.';
    } else {
      document.querySelector('#jarak-bendungan').textContent =
        'Lokasi laporan tidak tersedia.';
    }

    panelDetail.hidden = false;
    overlayDetail.hidden = false;
    document.querySelector('#tutup-detail').focus();
    requestAnimationFrame(() => petaDetail?.invalidateSize());
  } catch (galat) {
    console.error(galat);
    window.tampilkanToast(galat.message, 'gagal');
  }
}

document.querySelector('#filter-status').addEventListener('change', ambilFilter);
document.querySelector('#filter-jenis').addEventListener('change', ambilFilter);
document.querySelector('#filter-bendungan').addEventListener('change', ambilFilter);
document.querySelector('#filter-mulai').addEventListener('change', ambilFilter);
document.querySelector('#filter-akhir').addEventListener('change', ambilFilter);
document.querySelector('#cari-laporan').addEventListener('input', () => {
  clearTimeout(jedaCari);
  jedaCari = setTimeout(ambilFilter, 300);
});

document.querySelector('#halaman-sebelumnya').addEventListener('click', () => {
  halaman = Math.max(1, halaman - 1);
  muatTabel();
});
document.querySelector('#halaman-berikutnya').addEventListener('click', () => {
  halaman = Math.min(jumlahHalaman, halaman + 1);
  muatTabel();
});

document.querySelectorAll('[data-urut]').forEach(tombol => {
  tombol.addEventListener('click', () => {
    const kolom = tombol.dataset.urut;
    arah = urut === kolom && arah === 'ASC' ? 'DESC' : 'ASC';
    urut = kolom;
    document.querySelectorAll('thead th').forEach(th => th.removeAttribute('aria-sort'));
    tombol.closest('th').setAttribute(
      'aria-sort',
      arah === 'ASC' ? 'ascending' : 'descending'
    );
    halaman = 1;
    muatTabel();
  });
});

tbody.addEventListener('click', acara => {
  const baris = acara.target.closest('tr[data-id]');
  if (!baris) return;
  tampilkanDetail(baris.dataset.id, acara.target);
});
tbody.addEventListener('keydown', acara => {
  if ((acara.key === 'Enter' || acara.key === ' ') &&
      acara.target.matches('tr[data-id]')) {
    acara.preventDefault();
    tampilkanDetail(acara.target.dataset.id, acara.target);
  }
});

document.querySelector('#tutup-detail').addEventListener('click', tutupDetail);
overlayDetail.addEventListener('click', tutupDetail);
document.addEventListener('keydown', acara => {
  if (acara.key === 'Escape' && !panelDetail.hidden) tutupDetail();
});

document.querySelector('#simpan-status').addEventListener('click', async acara => {
  if (!laporanAktif) return;
  const tombol = acara.currentTarget;
  tombol.disabled = true;
  try {
    const hasil = await mintaApi('api/admin/laporan-status.php', {
      method: 'POST',
      headers: { 'X-CSRF-Token': window.tokenCsrfAdmin },
      body: JSON.stringify({
        id: laporanAktif.id,
        status: document.querySelector('#status-baru').value
      })
    });
    const pesan = hasil.email_terkirim === false
      ? 'Status disimpan, email notifikasi gagal dikirim.'
      : hasil.email_terkirim === true
        ? 'Status disimpan dan email notifikasi berhasil dikirim.'
        : 'Status laporan berhasil diperbarui.';
    window.tampilkanToast(
      pesan,
      hasil.email_terkirim === false ? 'gagal' : 'sukses'
    );
    await muatTabel();
    await tampilkanDetail(laporanAktif.id, tombolSebelumnya);
  } catch (galat) {
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombol.disabled = false;
  }
});

document.querySelector('#hapus-laporan').addEventListener('click', async acara => {
  if (!laporanAktif) return;
  if (!confirm(`Hapus laporan ${laporanAktif.kode_tiket}? Tindakan ini tidak dapat dibatalkan.`)) {
    return;
  }
  const tombol = acara.currentTarget;
  tombol.disabled = true;
  try {
    await mintaApi('api/admin/laporan.php', {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': window.tokenCsrfAdmin },
      body: JSON.stringify({ id: laporanAktif.id })
    });
    window.tampilkanToast('Laporan berhasil dihapus.');
    tutupDetail();
    await muatTabel();
  } catch (galat) {
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombol.disabled = false;
  }
});

document.querySelector('#ekspor-csv').addEventListener('click', async acara => {
  const tombol = acara.currentTarget;
  tombol.disabled = true;
  try {
    const query = new URLSearchParams(parameterFilter);
    query.set('urut', urut);
    query.set('arah', arah);
    query.set('ekspor', '1');
    const hasil = await mintaApi(`api/admin/laporan.php?${query}`);
    const kolom = [
      ['Kode tiket', 'kode_tiket'],
      ['Bendungan', 'bendungan'],
      ['Jenis gangguan', 'jenis'],
      ['Nama pelapor', 'nama_pelapor'],
      ['Kontak', 'kontak'],
      ['Tanggal kejadian', 'waktu_kejadian'],
      ['Status', 'status']
    ];
    const escapeCsv = nilai =>
      `"${String(nilai ?? '').replace(/"/g, '""')}"`;
    const isi = [
      kolom.map(([judul]) => escapeCsv(judul)).join(','),
      ...hasil.data.map(item =>
        kolom.map(([, kunci]) => escapeCsv(item[kunci])).join(',')
      )
    ].join('\r\n');
    const url = URL.createObjectURL(
      new Blob(['\uFEFF', isi], { type: 'text/csv;charset=utf-8' })
    );
    const tautan = el('a', { href: url, download: 'laporan-bendungan.csv' });
    document.body.append(tautan);
    tautan.click();
    tautan.remove();
    URL.revokeObjectURL(url);
    window.tampilkanToast('Ekspor CSV berhasil dibuat.');
  } catch (galat) {
    window.tampilkanToast(galat.message, 'gagal');
  } finally {
    tombol.disabled = false;
  }
});

try {
  const filter = await mintaApi('api/admin/laporan.php?filter_data=1');
  isiPilihan(
    document.querySelector('#filter-jenis'),
    'Semua',
    'Semua jenis',
    filter.jenis
  );
  isiPilihan(
    document.querySelector('#filter-bendungan'),
    'Semua',
    'Semua bendungan',
    filter.bendungan
  );
  if (kataUrl) {
    document.querySelector('#cari-laporan').value = kataUrl;
    parameterFilter.set('cari', kataUrl);
  }
  if (['Baru', 'Diproses', 'Selesai'].includes(statusUrl)) {
    document.querySelector('#filter-status').value = statusUrl;
    parameterFilter.set('status', statusUrl);
  }
  await muatTabel();
  const idUrl = new URLSearchParams(location.search).get('id');
  if (idUrl) {
    await tampilkanDetail(idUrl, document.querySelector('#judul-halaman'));
  }
} catch (galat) {
  console.error(galat);
  aturStatus(galat.message);
  window.tampilkanToast(galat.message, 'gagal');
}
