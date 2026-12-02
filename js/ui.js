// ui.js - LAYER TAMPILAN (render DOM lewat createElement)
import { el } from './helper.js';

export function kartuBendungan(b) {
  return el('article', { class: 'kartu' },
    ...(b.foto ? [el('img', { src: b.foto, alt: `Foto ${b.nama}`, loading: 'lazy' })] : []),
    el('div', { class: 'kartu-isi' },
      el('h3', {}, b.nama),
      el('p', {}, `${b.jenis} - ${b.wilayah}`),
      el('span', { class: `lencana ${b.status === 'Baik' ? 'baik' : 'cek'}` }, b.status),
      el('meter', { min: 0, max: 100, value: b.terisi, 'aria-label': `Terisi ${b.terisi} persen` }),
      el('p', {}, `Terisi ${b.terisi}%`),
      el('a', { class: 'tombol kecil', href: `detail-bendungan.html?id=${encodeURIComponent(b.id)}` }, 'Detail')
    )
  );
}

export function pesanKosong(teks) {
  return el('p', { class: 'kosong' }, teks);
}

export function kartuLaporan(laporan) {
  return el('article', { class: 'kartu-laporan' },
    el('h3', {}, laporan.bendungan),
    el('p', {}, `Jenis gangguan: ${laporan.jenis}`),
    el('p', {}, `Pelapor: ${laporan.nama_pelapor}`),
    el('p', {}, `Warga terdampak: ${laporan.jumlah}`),
    el('p', {}, `Tanggal kejadian: ${laporan.tanggal}`),
    el('p', {}, laporan.keterangan)
  );
}
