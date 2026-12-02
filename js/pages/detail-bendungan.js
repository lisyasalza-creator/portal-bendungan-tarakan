// pages/detail-bendungan.js - detail, riwayat grafik, dan lokasi
import '../layout.js';
import '../menu.js';
import { ambilSatuBendungan, ambilRiwayat } from '../api.js';
import { el } from '../helper.js';

const parameter = new URLSearchParams(location.search);
const id = parameter.get('id');
const statusMuat = document.querySelector('#status-muat');
const detail = document.querySelector('#detail-bendungan');
const bagianGrafik = document.querySelector('#bagian-grafik');
const bagianCctv = document.querySelector('#bagian-cctv');
const bagianPeta = document.querySelector('#bagian-peta');
const pilihTahun = document.querySelector('#pilih-tahun');
const panelGrafik = document.querySelector('#panel-grafik');
const indikator = document.querySelector('#indikator-tren');
const infoCctv = document.querySelector('#info-cctv');
const wadahCctv = document.querySelector('#wadah-cctv');
const tombolTampilkanCctv = el(
  'button',
  { type: 'button', class: 'tombol' },
  'Tampilkan CCTV'
);
const tombolMuatUlangCctv = el(
  'button',
  { type: 'button', class: 'tombol garis', disabled: true },
  'Muat ulang'
);
const aksiCctv = el(
  'div',
  { class: 'aksi-cctv' },
  tombolTampilkanCctv,
  tombolMuatUlangCctv
);
wadahCctv.before(aksiCctv);
const namaBulan = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
let bendungan;
let grafik;
let jenisGrafik = 'volume';
let peta;
let urlCctv;
let jenisCctv;
let cctvDimuat = false;
let intervalSnapshot;

function normalisasiUrlCctv(nilai) {
  if (typeof nilai !== 'string') return null;
  const teks = nilai.trim();
  const polaRelatif = /^cctv\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

  if (polaRelatif.test(teks)) {
    return new URL(teks, document.baseURI);
  }
  if (teks.startsWith('//')) return null;

  try {
    const alamat = new URL(teks);
    if (alamat.username || alamat.password) return null;
    if (alamat.protocol === 'https:') return alamat;
    if (
      alamat.protocol === 'http:'
      && alamat.hostname === 'localhost'
      && location.hostname === 'localhost'
    ) {
      return alamat;
    }
  } catch {
    return null;
  }
  return null;
}

function tampilkanPlaceholderCctv(pesan) {
  wadahCctv.replaceChildren(
    el('p', { class: 'cctv-placeholder', role: 'status' }, pesan)
  );
  wadahCctv.hidden = false;
  infoCctv.textContent = '';
  infoCctv.hidden = true;
}

function tampilkanRingkasan() {
  document.querySelector('#judul-bendungan').textContent = bendungan.nama;
  document.querySelector('#wilayah-bendungan').textContent =
    `${bendungan.jenis} · ${bendungan.wilayah}`;
  const badge = document.querySelector('#status-bendungan');
  badge.textContent = bendungan.status;
  badge.classList.add(bendungan.status === 'Baik' ? 'baik' : 'cek');

  const kartu = [
    ['Kapasitas', `${bendungan.kapasitas} L/detik`],
    ['Volume tampungan saat ini', `${bendungan.volume_tampungan.toLocaleString('id-ID')} m³`],
    ['Tinggi muka air', `${bendungan.tinggi_muka_air} m`],
    ['Kekeruhan', `${bendungan.kekeruhan} NTU`],
    ['pH', bendungan.ph],
    ['Diperbarui', bendungan.diperbarui_pada]
  ];
  const ringkasan = document.querySelector('#ringkasan-bendungan');
  for (const [label, nilai] of kartu) {
    const kartuRingkas = el('article', { class: 'angka' },
      el('span', {}, label),
      el('strong', {}, nilai)
    );
    if (label === 'Volume tampungan saat ini') {
      kartuRingkas.append(
        el('progress', {
          max: bendungan.volume_maks,
          value: bendungan.volume_tampungan,
          'aria-label': `Volume ${Math.round(bendungan.terisi)} persen dari kapasitas`
        }),
        el('span', {}, `${Math.round(bendungan.terisi)}% dari volume maksimum`)
      );
    }
    ringkasan.append(kartuRingkas);
  }
  document.querySelector('#tautan-laporan').href =
    `lapor.html?bendungan=${encodeURIComponent(bendungan.id)}`;
  detail.hidden = false;
}

function nilaiGrafik(riwayat, kunci) {
  return namaBulan.map((_, indeks) => {
    const baris = riwayat.find(item => Number(item.bulan) === indeks + 1);
    return baris ? Number(baris[kunci]) : null;
  });
}

function bandingkanBulanTerakhir(riwayat, kunci, satuan) {
  const terurut = [...riwayat].sort((a, b) => Number(a.bulan) - Number(b.bulan));
  if (terurut.length < 2) return 'Belum cukup data untuk membandingkan dua bulan.';
  const kini = Number(terurut[terurut.length - 1][kunci]);
  const lalu = Number(terurut[terurut.length - 2][kunci]);
  const selisih = kini - lalu;
  if (selisih === 0) return `Tidak berubah dibanding bulan lalu (${kini} ${satuan}).`;
  const arah = selisih > 0 ? 'naik' : 'turun';
  return `${arah[0].toUpperCase()}${arah.slice(1)} ${Math.abs(selisih).toFixed(2)} ${satuan} dibanding bulan lalu.`;
}

function siapkanDataGrafik(riwayat) {
  const sumbu = {
    x: { title: { display: true, text: 'Bulan' } },
    y: { beginAtZero: true }
  };
  let datasets;
  if (jenisGrafik === 'volume') {
    datasets = [{
      label: 'Volume tampungan (m³)',
      data: nilaiGrafik(riwayat, 'volume'),
      borderColor: '#0f6b7a',
      backgroundColor: 'rgba(15, 107, 122, 0.18)',
      fill: true,
      tension: 0.3
    }];
  } else if (jenisGrafik === 'tinggi_muka_air') {
    datasets = [{
      label: 'Tinggi muka air (m)',
      data: nilaiGrafik(riwayat, 'tinggi_muka_air'),
      borderColor: '#1b7a4b',
      backgroundColor: 'rgba(27, 122, 75, 0.15)',
      tension: 0.3
    }];
  } else {
    datasets = [
      {
        label: 'Kekeruhan (NTU)',
        data: nilaiGrafik(riwayat, 'kekeruhan'),
        borderColor: '#a85a05',
        yAxisID: 'y',
        tension: 0.3
      },
      {
        label: 'pH',
        data: nilaiGrafik(riwayat, 'ph'),
        borderColor: '#6c4ca1',
        yAxisID: 'y1',
        tension: 0.3
      }
    ];
    sumbu.y1 = {
      position: 'right',
      min: 0,
      max: 14,
      grid: { drawOnChartArea: false }
    };
  }

  if (grafik) grafik.destroy();
  grafik = new Chart(document.querySelector('#grafik-riwayat'), {
    type: 'line',
    data: { labels: namaBulan, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      scales: sumbu,
      plugins: {
        tooltip: { enabled: true },
        legend: { position: 'bottom' }
      }
    }
  });

  if (jenisGrafik === 'kualitas') {
    indikator.textContent = [
      bandingkanBulanTerakhir(riwayat, 'kekeruhan', 'NTU'),
      bandingkanBulanTerakhir(riwayat, 'ph', 'pH')
    ].join(' ');
  } else {
    const kunci = jenisGrafik;
    const satuan = jenisGrafik === 'volume' ? 'm³' : 'm';
    indikator.textContent = bandingkanBulanTerakhir(riwayat, kunci, satuan);
  }
}

async function muatRiwayat(tahun) {
  try {
    const hasil = await ambilRiwayat(id, tahun);
    siapkanDataGrafik(hasil.data);
  } catch (galat) {
    console.error(galat);
    indikator.textContent = galat.message;
  }
}

function siapkanPeta() {
  peta = L.map('peta-bendungan').setView(
    [bendungan.latitude, bendungan.longitude],
    14
  );
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(peta);
  L.marker([bendungan.latitude, bendungan.longitude])
    .addTo(peta)
    .bindPopup(el('span', {}, bendungan.nama))
    .openPopup();
}

function berhentiMemperbaruiSnapshot() {
  if (intervalSnapshot) {
    clearInterval(intervalSnapshot);
    intervalSnapshot = null;
  }
}

function gagalMemuatCctv() {
  berhentiMemperbaruiSnapshot();
  tampilkanPlaceholderCctv('Pantauan CCTV gagal dimuat.');
  infoCctv.textContent = 'Periksa koneksi atau tekan "Muat ulang".';
  infoCctv.hidden = false;
}

function alamatSnapshot() {
  const alamat = new URL(urlCctv);
  alamat.searchParams.set('t', String(Date.now()));
  return alamat.href;
}

function perbaruiSnapshot(gambar) {
  gambar.setAttribute('src', alamatSnapshot());
}

function muatCctv() {
  berhentiMemperbaruiSnapshot();
  wadahCctv.replaceChildren();
  wadahCctv.hidden = true;
  infoCctv.textContent = 'Memuat pantauan CCTV...';
  infoCctv.hidden = false;

  if (jenisCctv === 'embed') {
    const bingkai = document.createElement('iframe');
    bingkai.setAttribute('loading', 'lazy');
    bingkai.setAttribute('title', `Pantauan CCTV ${bendungan.nama}`);
    bingkai.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    bingkai.setAttribute('referrerpolicy', 'no-referrer');
    bingkai.setAttribute('allowfullscreen', '');
    bingkai.addEventListener('error', gagalMemuatCctv);
    wadahCctv.replaceChildren(bingkai);
    wadahCctv.hidden = false;
    bingkai.setAttribute('src', urlCctv);
    infoCctv.textContent = `Pantauan CCTV ${bendungan.nama}.`;
    return;
  }

  if (jenisCctv === 'gambar') {
    const gambar = document.createElement('img');
    gambar.setAttribute('alt', `Snapshot CCTV ${bendungan.nama}`);
    gambar.addEventListener('load', () => {
      const waktu = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(new Date());
      infoCctv.textContent = `Terakhir diperbarui: ${waktu}`;
    });
    gambar.addEventListener('error', gagalMemuatCctv);
    wadahCctv.replaceChildren(gambar);
    wadahCctv.hidden = false;
    perbaruiSnapshot(gambar);
    if (!document.hidden) {
      intervalSnapshot = setInterval(() => perbaruiSnapshot(gambar), 15000);
    }
    return;
  }

  if (jenisCctv === 'video') {
    const video = document.createElement('video');
    video.setAttribute('controls', '');
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('preload', 'none');
    video.addEventListener('error', gagalMemuatCctv);
    wadahCctv.replaceChildren(video);
    wadahCctv.hidden = false;
    video.setAttribute('src', urlCctv);
    infoCctv.textContent = `Video pantauan ${bendungan.nama}. Tekan putar untuk memulai.`;
    return;
  }

  infoCctv.textContent = 'Jenis tampilan CCTV belum dikonfigurasi dengan benar.';
}

function siapkanCctv() {
  bagianCctv.hidden = false;
  const sumber = typeof bendungan.cctv_url === 'string'
    ? bendungan.cctv_url.trim()
    : '';
  if (!sumber) {
    aksiCctv.hidden = true;
    tampilkanPlaceholderCctv(
      'Rekaman CCTV untuk lokasi ini belum tersedia.'
    );
    return;
  }

  const alamat = normalisasiUrlCctv(sumber);
  if (!alamat) {
    aksiCctv.hidden = true;
    tampilkanPlaceholderCctv('URL CCTV tidak valid. Hubungi administrator.');
    return;
  }

  jenisCctv = bendungan.cctv_tipe;
  if (!['embed', 'gambar', 'video'].includes(jenisCctv)) {
    aksiCctv.hidden = true;
    tampilkanPlaceholderCctv(
      'Jenis tampilan CCTV belum dikonfigurasi dengan benar.'
    );
    return;
  }

  urlCctv = alamat.href;
  aksiCctv.hidden = false;
  wadahCctv.replaceChildren();
  wadahCctv.hidden = true;
  infoCctv.hidden = false;
  infoCctv.textContent =
    'Untuk menjaga privasi dan menghemat data, CCTV hanya dimuat setelah diminta.';
  tombolTampilkanCctv.addEventListener('click', () => {
    cctvDimuat = true;
    tombolTampilkanCctv.hidden = true;
    tombolMuatUlangCctv.disabled = false;
    muatCctv();
  }, { once: true });
  tombolMuatUlangCctv.addEventListener('click', muatCctv);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    berhentiMemperbaruiSnapshot();
    return;
  }
  if (cctvDimuat && jenisCctv === 'gambar') {
    const gambar = wadahCctv.querySelector('img');
    if (gambar) {
      perbaruiSnapshot(gambar);
      intervalSnapshot = setInterval(() => perbaruiSnapshot(gambar), 15000);
    }
  }
});
window.addEventListener('pagehide', berhentiMemperbaruiSnapshot);
window.addEventListener('pageshow', () => {
  if (!document.hidden && cctvDimuat && jenisCctv === 'gambar') {
    const gambar = wadahCctv.querySelector('img');
    if (gambar && !intervalSnapshot) {
      perbaruiSnapshot(gambar);
      intervalSnapshot = setInterval(() => perbaruiSnapshot(gambar), 15000);
    }
  }
});

document.querySelectorAll('[data-grafik]').forEach(tombol => {
  tombol.addEventListener('click', () => {
    jenisGrafik = tombol.dataset.grafik;
    document.querySelectorAll('[data-grafik]').forEach(item => {
      item.setAttribute('aria-selected', String(item === tombol));
    });
    panelGrafik.setAttribute('aria-labelledby', tombol.id);
    muatRiwayat(pilihTahun.value);
  });
});

pilihTahun.addEventListener('change', () => muatRiwayat(pilihTahun.value));

function tampilkanTidakDitemukan() {
  statusMuat.classList.remove('memuat');
  statusMuat.replaceChildren(
    'Data bendungan tidak ditemukan. ',
    el('a', { href: 'bendungan.html' }, 'Kembali ke Data Bendungan')
  );
}

async function mulaiHalaman() {
  if (!id) {
    tampilkanTidakDitemukan();
    return;
  }

  try {
    bendungan = await ambilSatuBendungan(id);
  } catch (galat) {
    console.error(galat);
    if (galat.message === 'Data bendungan tidak ditemukan.') {
      tampilkanTidakDitemukan();
    } else {
      statusMuat.classList.remove('memuat');
      statusMuat.textContent =
        'Data bendungan gagal dimuat. Coba muat ulang halaman.';
    }
    return;
  }

  tampilkanRingkasan();
  bagianGrafik.hidden = false;
  siapkanCctv();
  bagianPeta.hidden = false;
  statusMuat.classList.remove('memuat');
  statusMuat.textContent = '';

  try {
    const tahunSekarang = new Date().getFullYear();
    const hasilRiwayat = await ambilRiwayat(id, tahunSekarang);
    const tahunTersedia = hasilRiwayat.tahun_tersedia.length
      ? hasilRiwayat.tahun_tersedia
      : [tahunSekarang];
    tahunTersedia.forEach(tahun => {
      pilihTahun.append(el('option', { value: tahun }, tahun));
    });
    siapkanDataGrafik(hasilRiwayat.data);
  } catch (galat) {
    console.error(galat);
    indikator.textContent = 'Riwayat bendungan gagal dimuat.';
  }

  try {
    siapkanPeta();
  } catch (galat) {
    console.error(galat);
    document.querySelector('#peta-bendungan').textContent =
      'Peta tidak dapat dimuat. Periksa koneksi internet.';
  }
}

mulaiHalaman();
