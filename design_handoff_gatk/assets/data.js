/* ============================================================
   GATK — mock data layer
   ============================================================ */
const DB = {
  user: { name: 'Admin GATK', email: 'admin@gatk.dev', role: 'Admin', divisi: 'IT', initials: 'AG' },

  // ---- Inventory items ----
  items: [
    { kode: 'ATK-001', nama: 'Pulpen Standard',   kategori: 'Alat Tulis',   satuan: 'pcs', stok: 100, min: 20, masuk: 0,  keluar: 30, desc: 'Pulpen tinta hitam 0.7mm, tulisan halus dan cepat kering. Cocok untuk kebutuhan administrasi harian.' },
    { kode: 'ATK-002', nama: 'Kertas A4 80gsm',   kategori: 'Kertas',       satuan: 'rim', stok: 49,  min: 10, masuk: 0,  keluar: 1,  desc: 'Kertas HVS ukuran A4 gramasi 80gsm, putih cerah. Isi 500 lembar per rim untuk printer & fotokopi.' },
    { kode: 'ATK-003', nama: 'Stapler Joyko',     kategori: 'Perkakas',     satuan: 'pcs', stok: 15,  min: 5,  masuk: 0,  keluar: 0,  desc: 'Stapler ukuran sedang untuk isi staples No.10. Konstruksi logam, tahan untuk pemakaian rutin kantor.' },
    { kode: 'ATK-004', nama: 'Pensil 2B',         kategori: 'Alat Tulis',   satuan: 'pcs', stok: 80,  min: 15, masuk: 0,  keluar: 0,  desc: 'Pensil kayu grade 2B, goresan pekat dan mudah dihapus. Ideal untuk menulis, sketsa, dan mengisi formulir.' },
    { kode: 'ATK-005', nama: 'Spidol Whiteboard', kategori: 'Alat Tulis',   satuan: 'pcs', stok: 25,  min: 5,  masuk: 0,  keluar: 0,  desc: 'Spidol papan tulis tinta non-permanen, mudah dihapus. Tersedia warna hitam, biru, dan merah.' },
  ],

  // ---- Requests (permintaan) ----
  requests: [
    { kode: 'PR-2026-004', peminta: 'Staff Demo', divisi: 'HR', lokasi: 'Lt. 3 — HR', tanggal: '31/5/2026', dibuat: '31/5/2026, 10.12', diperbarui: '31/5/2026, 13.06', status: 'Disetujui', items: [{ nama: 'Pulpen Standard', kode: 'ATK-001', qty: 10, satuan: 'pcs' }] },
    { kode: 'PR-2026-003', peminta: 'Staff Demo', divisi: 'HR', lokasi: 'Lt. 3 — HR', tanggal: '31/5/2026', dibuat: '31/5/2026, 09.40', diperbarui: '31/5/2026, 09.40', status: 'Menunggu', items: [{ nama: 'Kertas A4 80gsm', kode: 'ATK-002', qty: 1, satuan: 'rim' }] },
    { kode: 'PR-2026-002', peminta: 'Staff Demo', divisi: 'HR', lokasi: 'Lt. 3 — HR', tanggal: '31/5/2026', dibuat: '31/5/2026, 08.55', diperbarui: '31/5/2026, 08.55', status: 'Menunggu', items: [{ nama: 'Pensil 2B', kode: 'ATK-004', qty: 12, satuan: 'pcs' }, { nama: 'Spidol Whiteboard', kode: 'ATK-005', qty: 4, satuan: 'pcs' }] },
    { kode: 'PR-2026-001', peminta: 'Petugas Demo', divisi: 'GA', lokasi: 'Lt. 1 — GA', tanggal: '30/5/2026', dibuat: '30/5/2026, 14.20', diperbarui: '30/5/2026, 16.05', status: 'Selesai', items: [{ nama: 'Pulpen Standard', kode: 'ATK-001', qty: 20, satuan: 'pcs' }] },
  ],

  // ---- Users ----
  users: [
    { nama: 'diki',         email: 'firmansyahdiky06@gmail.com', divisi: 'GA', role: 'Staff',   status: 'Menunggu', initials: 'DI' },
    { nama: 'Petugas Demo', email: 'petugas@gatk.dev',           divisi: 'GA', role: 'Petugas', status: 'Aktif',    initials: 'PD' },
    { nama: 'Staff Demo',   email: 'staff@gatk.dev',             divisi: 'HR', role: 'Staff',   status: 'Aktif',    initials: 'SD' },
    { nama: 'Admin GATK',   email: 'admin@gatk.dev',             divisi: 'IT', role: 'Admin',   status: 'Aktif',    initials: 'AG' },
  ],

  // ---- Stock log (mutasi) ----
  stocklog: [
    { tgl: '31/5/2026, 13.06', kode: 'ATK-001', nama: 'Pulpen Standard',   tipe: 'Permintaan', qty: -10, ref: 'PR-2026-004', oleh: 'Admin GATK', sisa: 100 },
    { tgl: '31/5/2026, 11.20', kode: 'ATK-002', nama: 'Kertas A4 80gsm',   tipe: 'Permintaan', qty: -1,  ref: 'PR-2026-005', oleh: 'Admin GATK', sisa: 49  },
    { tgl: '30/5/2026, 16.05', kode: 'ATK-001', nama: 'Pulpen Standard',   tipe: 'Permintaan', qty: -20, ref: 'PR-2026-001', oleh: 'Admin GATK', sisa: 110 },
    { tgl: '29/5/2026, 09.10', kode: 'ATK-004', nama: 'Pensil 2B',         tipe: 'Penyesuaian', qty: -3, ref: 'ADJ-014',     oleh: 'Admin GATK', sisa: 80  },
    { tgl: '28/5/2026, 10.30', kode: 'ATK-003', nama: 'Stapler Joyko',     tipe: 'Restock',    qty: +15, ref: 'RST-009',     oleh: 'Petugas Demo', sisa: 15 },
  ],

  // 7-day stock movement (units out per day) for sparkline
  weekFlow: [4, 7, 3, 9, 6, 11, 5],
  weekDays: ['Sen','Sel','Rab','Kam','Jum','Sab','Min'],
};

/* status -> badge class + label */
const STATUS = {
  'Disetujui': 'badge-ok',
  'Menunggu':  'badge-warn',
  'Selesai':   'badge-info',
  'Ditolak':   'badge-danger',
  'Aktif':     'badge-ok',
  'Nonaktif':  'badge-slate',
  'Normal':    'badge-ok',
  'Menipis':   'badge-warn',
  'Habis':     'badge-danger',
};
function statusBadge(s, plain) {
  const cls = STATUS[s] || 'badge-slate';
  const label = s === 'Menunggu' ? 'Menunggu' : s;
  return `<span class="badge ${cls}">${label}</span>`;
}
