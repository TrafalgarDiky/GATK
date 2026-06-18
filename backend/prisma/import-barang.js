/**
 * Script import data barang dari Excel.
 * Jalankan: node prisma/import-barang.js
 *
 * - skipDuplicates: true  → kode yang sudah ada di DB tidak di-overwrite
 * - Semua kategori = 'Alat Tulis Kantor' sesuai permintaan
 * - satuan diisi berdasarkan jenis barang (pcs / rim / roll / box / botol)
 * - stok & stokMinimum default 0 — update manual setelah import
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const KATEGORI = 'Alat Tulis Kantor'

const BARANG = [
  // ── AMPLOP ───────────────────────────────────────────────────
  { kodeBarang: 'ATK00001', namaBarang: 'AMPLOP BESAR',               satuan: 'pcs' },
  { kodeBarang: 'ATK00002', namaBarang: 'AMPLOP COKELAT BERTALI',     satuan: 'pcs' },
  { kodeBarang: 'ATK00003', namaBarang: 'AMPLOP COKELAT KECIL',       satuan: 'pcs' },
  { kodeBarang: 'ATK00004', namaBarang: 'AMPLOP COKELAT UKURAN A4',   satuan: 'pcs' },
  { kodeBarang: 'ATK00005', namaBarang: 'AMPLOP COKELAT UKURAN F4',   satuan: 'pcs' },
  { kodeBarang: 'ATK00006', namaBarang: 'AMPLOP KECIL',               satuan: 'pcs' },
  { kodeBarang: 'ATK00007', namaBarang: 'AMPLOP SEDANG',              satuan: 'pcs' },
  // ── B ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK05183', namaBarang: 'BANTEX BOOK DISPLAY',        satuan: 'pcs' },
  { kodeBarang: 'ATK00009', namaBarang: 'BATERAI AA',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00010', namaBarang: 'BATERAI AAA',                satuan: 'pcs' },
  { kodeBarang: 'ATK00011', namaBarang: 'BATERAI KALKULATOR',         satuan: 'pcs' },
  { kodeBarang: 'ATK00014', namaBarang: 'BINDER CLIPS 105',           satuan: 'box' },
  { kodeBarang: 'ATK00017', namaBarang: 'BINDER KLIP 107',            satuan: 'box' },
  { kodeBarang: 'ATK05017', namaBarang: 'BINDER KLIP 111',            satuan: 'box' },
  { kodeBarang: 'ATK00021', namaBarang: 'BOX FILE JUMBO 4011',        satuan: 'pcs' },
  { kodeBarang: 'ATK00022', namaBarang: 'BOX FILE JUMBO 4012',        satuan: 'pcs' },
  { kodeBarang: 'ATK00025', namaBarang: 'BUKU FOLIO',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00026', namaBarang: 'BUKU KWINTANSI BESAR',       satuan: 'pcs' },
  { kodeBarang: 'ATK00027', namaBarang: 'BUKU KWINTANSI KECIL',       satuan: 'pcs' },
  { kodeBarang: 'ATK00028', namaBarang: 'BUKU TULIS 100 LEMBAR',      satuan: 'pcs' },
  { kodeBarang: 'ATK00032', namaBarang: 'BUSSINES FILE',              satuan: 'pcs' },
  // ── C ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00036', namaBarang: 'CLIPBOARD',                  satuan: 'pcs' },
  { kodeBarang: 'ATK00037', namaBarang: 'CUTTER BESAR',               satuan: 'pcs' },
  { kodeBarang: 'ATK00038', namaBarang: 'CUTTER KECIL',               satuan: 'pcs' },
  // ── D ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK05169', namaBarang: 'DISPENSER TAPE LAKBAN',      satuan: 'pcs' },
  { kodeBarang: 'ATK00008', namaBarang: 'DISPLAY BOOK',               satuan: 'pcs' },
  { kodeBarang: 'ATK00172', namaBarang: 'DOCUMENT TRAY',              satuan: 'pcs' },
  { kodeBarang: 'ATK00044', namaBarang: 'DOUBLE TAPE BESAR',          satuan: 'pcs' },
  { kodeBarang: 'ATK05213', namaBarang: 'DOUBLE TAPE KECIL',          satuan: 'pcs' },
  { kodeBarang: 'BP00154',  namaBarang: 'DOUBLE TAPE PUTIH',          satuan: 'pcs' },
  // ── F ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00047', namaBarang: 'FLIP CHARTS',                satuan: 'pcs' },
  { kodeBarang: 'ATK00048', namaBarang: 'FORM SJ TTBTL (3 PLY)',      satuan: 'rim' },
  { kodeBarang: 'ATK00049', namaBarang: 'FORM SJ TTBTL (4 PLY)',      satuan: 'rim' },
  // ── G ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00052', namaBarang: 'GUNTING BIASA',              satuan: 'pcs' },
  // ── I ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00054', namaBarang: 'ISI CUTTER KECIL',           satuan: 'pcs' },
  { kodeBarang: 'ATK00055', namaBarang: 'ISI PENSIL MEKANIK',         satuan: 'pcs' },
  { kodeBarang: 'ATK00059', namaBarang: 'ISI STAPLES KECIL',          satuan: 'box' },
  { kodeBarang: 'ATK00056', namaBarang: 'ISOLASI 1/2 INCH X 10 YDS X 12 ROLL', satuan: 'roll' },
  { kodeBarang: 'ATK00057', namaBarang: 'ISOLASI LEBAR 2 CM',         satuan: 'roll' },
  { kodeBarang: 'ATK00058', namaBarang: 'ISOLASI PAN FIX 12 MM X 6 M X 12 ROLL', satuan: 'roll' },
  // ── K ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK05061', namaBarang: 'KALKULATOR BIASA',           satuan: 'pcs' },
  { kodeBarang: 'ATK00063', namaBarang: 'KERTAS BUFFALO',             satuan: 'rim' },
  { kodeBarang: 'ATK00065', namaBarang: 'KERTAS HVS A3 75 GRAM',      satuan: 'rim' },
  { kodeBarang: 'ATK05058', namaBarang: 'KERTAS HVS A4 60 GRAM',      satuan: 'rim' },
  { kodeBarang: 'ATK00066', namaBarang: 'KERTAS HVS A4 70 GRAM',      satuan: 'rim' },
  { kodeBarang: 'ATK00067', namaBarang: 'KERTAS HVS F4 75 GRAM',      satuan: 'rim' },
  { kodeBarang: 'ATK00069', namaBarang: 'KERTAS STRUK',               satuan: 'roll' },
  // ── L ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00173', namaBarang: 'LAKBAN HITAM BESAR',         satuan: 'roll' },
  { kodeBarang: 'ATK00071', namaBarang: 'LEM POVINAL 500 ML',         satuan: 'botol' },
  { kodeBarang: 'ATK00072', namaBarang: 'LEM STIK UHU',               satuan: 'pcs' },
  // ── M ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00075', namaBarang: 'MAP ACCO',                   satuan: 'pcs' },
  { kodeBarang: 'ATK00074', namaBarang: 'MAP BENING',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00076', namaBarang: 'MAP MEREK BIOLA',            satuan: 'pcs' },
  { kodeBarang: 'ATK00077', namaBarang: 'MAP PLASTIK KANCING',        satuan: 'pcs' },
  // ── O ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00079', namaBarang: 'ODNER BANTEX A4',            satuan: 'pcs' },
  { kodeBarang: 'ATK00080', namaBarang: 'ODNER BANTEX LANDSCAPE',     satuan: 'pcs' },
  // ── P ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00081', namaBarang: 'PAPER CLIPS NO. 3',          satuan: 'box' },
  { kodeBarang: 'ATK00082', namaBarang: 'PAPER CLIPS NO. 5',          satuan: 'box' },
  { kodeBarang: 'ATK00086', namaBarang: 'PAPER CLIPS ODNER',          satuan: 'box' },
  { kodeBarang: 'ATK05184', namaBarang: 'PEMBOLONG KERTAS',           satuan: 'pcs' },
  { kodeBarang: 'ATK00087', namaBarang: 'PEMBATAS BENING BUTTERFLY 30 CM', satuan: 'pcs' },
  { kodeBarang: 'ATK00088', namaBarang: 'PENGGARIS BESI 30 CM',       satuan: 'pcs' },
  { kodeBarang: 'ATK00089', namaBarang: 'PENGHAPUS PAPAN TULIS',      satuan: 'pcs' },
  { kodeBarang: 'ATK00090', namaBarang: 'PENGHAPUS PENSIL',           satuan: 'pcs' },
  { kodeBarang: 'ATK00091', namaBarang: 'PENSIL MEKANIK',             satuan: 'pcs' },
  { kodeBarang: 'ATK00096', namaBarang: 'POST IT BESAR',              satuan: 'pcs' },
  { kodeBarang: 'ATK00097', namaBarang: 'POST IT INDEX AND MARK',     satuan: 'pcs' },
  { kodeBarang: 'ATK00099', namaBarang: 'POST IT MARK AND NOTES',     satuan: 'pcs' },
  { kodeBarang: 'ATK00100', namaBarang: 'POST IT SEDANG',             satuan: 'pcs' },
  { kodeBarang: 'ATK00101', namaBarang: 'PULPEN BIRU',                satuan: 'pcs' },
  { kodeBarang: 'ATK05162', namaBarang: 'PULPEN HITAM',               satuan: 'pcs' },
  { kodeBarang: 'ATK05103', namaBarang: 'PULPEN MERAH',               satuan: 'pcs' },
  { kodeBarang: 'ATK05105', namaBarang: 'PUNCH KECIL',                satuan: 'pcs' },
  // ── S ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00112', namaBarang: 'SNOWMAN DRAWING PEN HITAM 0.5', satuan: 'pcs' },
  { kodeBarang: 'ATK00117', namaBarang: 'SPIDOL BESAR WARNA BIRU',    satuan: 'pcs' },
  { kodeBarang: 'ATK00118', namaBarang: 'SPIDOL BESAR WARNA HITAM',   satuan: 'pcs' },
  { kodeBarang: 'ATK00119', namaBarang: 'SPIDOL BESAR WARNA MERAH',   satuan: 'pcs' },
  { kodeBarang: 'ATK00123', namaBarang: 'SPIDOL KECIL HITAM',         satuan: 'pcs' },
  { kodeBarang: 'ATK05201', namaBarang: 'SPIDOL PERMANEN KECIL MERAH', satuan: 'pcs' },
  { kodeBarang: 'ATK00124', namaBarang: 'SPIDOL PERMANEN SEDANG BIRU', satuan: 'pcs' },
  { kodeBarang: 'ATK00125', namaBarang: 'SPIDOL PERMANEN SEDANG HITAM', satuan: 'pcs' },
  { kodeBarang: 'ATK00126', namaBarang: 'SPIDOL PERMANEN SEDANG MERAH', satuan: 'pcs' },
  { kodeBarang: 'ATK00113', namaBarang: 'SPIDOL SEDANG BIRU',         satuan: 'pcs' },
  { kodeBarang: 'ATK00116', namaBarang: 'SPIDOL SEDANG HIJAU',        satuan: 'pcs' },
  { kodeBarang: 'ATK00114', namaBarang: 'SPIDOL SEDANG HITAM',        satuan: 'pcs' },
  { kodeBarang: 'ATK00131', namaBarang: 'STABILO HIJAU',              satuan: 'pcs' },
  { kodeBarang: 'ATK00170', namaBarang: 'STABILO KUNING',             satuan: 'pcs' },
  { kodeBarang: 'ATK05135', namaBarang: 'STABILO UNGU',               satuan: 'pcs' },
  { kodeBarang: 'ATK00239', namaBarang: 'STAPLES HD-50',              satuan: 'box' },
  // ── T ────────────────────────────────────────────────────────
  { kodeBarang: 'ATK00229', namaBarang: 'TAPE DISPENSER',             satuan: 'pcs' },
  { kodeBarang: 'ATK00140', namaBarang: 'TINTA EPSON 664 WARNA CYAN', satuan: 'botol' },
  { kodeBarang: 'ATK00142', namaBarang: 'TINTA EPSON 664 WARNA HITAM', satuan: 'botol' },
  { kodeBarang: 'ATK00141', namaBarang: 'TINTA EPSON 664 WARNA KUNING', satuan: 'botol' },
  { kodeBarang: 'ATK00144', namaBarang: 'TINTA MANIS HITAM',          satuan: 'botol' },
  { kodeBarang: 'ATK05083', namaBarang: 'TINTA MANIS UNGU',           satuan: 'botol' },
  { kodeBarang: 'ATK05157', namaBarang: 'TINTA PRINTER EPSON 003 WARNA BIRU (C)',  satuan: 'botol' },
  { kodeBarang: 'ATK05193', namaBarang: 'TINTA PRINTER EPSON 003 WARNA HITAM (Bk)', satuan: 'botol' },
  { kodeBarang: 'ATK05158', namaBarang: 'TINTA PRINTER EPSON 003 WARNA MERAH (M)', satuan: 'botol' },
  { kodeBarang: 'BP00234',  namaBarang: 'TINTA SNOWMAN PERMANENT',    satuan: 'botol' },
  { kodeBarang: 'ATK05163', namaBarang: 'TINTA STAMPAD BIRU',         satuan: 'botol' },
  { kodeBarang: 'ATK05196', namaBarang: 'TONER 107A',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00154', namaBarang: 'TONER 12 A',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00155', namaBarang: 'TONER 17 A',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00190', namaBarang: 'TONER 79 A',                 satuan: 'pcs' },
  { kodeBarang: 'ATK00156', namaBarang: 'TONER 85 A',                 satuan: 'pcs' },
  // ── TY ───────────────────────────────────────────────────────
  { kodeBarang: 'ATK00160', namaBarang: 'TYPE-EX KERTAS',             satuan: 'pcs' },
  // ── BEBAN PERLENGKAPAN KANTOR PASAR ──────────────────────────
  { kodeBarang: 'BP00824',  namaBarang: 'LAKBAN BENING',              satuan: 'roll' },
  { kodeBarang: 'ATK08205', namaBarang: 'STABILO PINK MUDA',          satuan: 'pcs' },
  { kodeBarang: 'ATK08290', namaBarang: 'NOTA KONTAN',                satuan: 'pcs' },
  { kodeBarang: 'ATK05278', namaBarang: 'ORDNER BESAR UKURAN F4',     satuan: 'pcs' },
  { kodeBarang: 'ATK08285', namaBarang: 'PLASTIK ISI ORDNER F4',      satuan: 'pcs' },
  // ── BEBAN PERLENGKAPAN KANTOR PUSAT ──────────────────────────
  { kodeBarang: 'SV00055',  namaBarang: 'POST IT SIGN HERE',          satuan: 'pcs' },
  // ── BEBAN PERLENGKAPAN KANTOR ─────────────────────────────────
  { kodeBarang: 'ATK05291', namaBarang: 'SPIDOL SNOWMAN NON-PERMANEN WARNA HIJAU', satuan: 'pcs' },
  { kodeBarang: 'ATK05293', namaBarang: 'TAS DOKUMEN',                satuan: 'pcs' },
  // ── BEBAN PERLENGKAPAN / MATERI A1 ───────────────────────────
  { kodeBarang: 'ATK08078', namaBarang: 'MATERIAL 10000',             satuan: 'pcs' },
]

async function main() {
  console.log(`Memulai import ${BARANG.length} barang...`)

  const result = await prisma.barang.createMany({
    data: BARANG.map(b => ({
      kodeBarang:   b.kodeBarang,
      namaBarang:   b.namaBarang,
      kategori:     KATEGORI,
      satuan:       b.satuan,
      stok:         0,
      stokMinimum:  0,
    })),
    skipDuplicates: true,
  })

  console.log(`✓ Berhasil insert: ${result.count} barang`)
  console.log(`  Dilewati (kode sudah ada): ${BARANG.length - result.count}`)

  if (result.count < BARANG.length) {
    console.log('\nCatatan: beberapa kode sudah ada di database dan tidak di-overwrite.')
  }
}

main()
  .catch(e => {
    console.error('Import gagal:', e.message)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
