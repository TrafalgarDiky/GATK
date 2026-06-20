/**
 * src/services/laporan.service.js
 *
 * Business logic laporan agregat (Phase 6).
 * Read-only — sumber audit log_stok / stok_masuk.
 */

import prisma from '../config/prisma.js';

const JENIS_LOG_STOK_ALL = [
  'PERMINTAAN_DISETUJUI',
  'RESTOCK',
  'PENYESUAIAN',
];

// =============================================================
// Internal helpers
// =============================================================

/**
 * Build WHERE Prisma untuk filter search snapshot stok.
 *
 * @param {string | undefined} search
 * @returns {import('@prisma/client').Prisma.BarangWhereInput}
 */
function buildBarangSearchWhere(search) {
  if (!search) return {};

  return {
    OR: [
      { kodeBarang: { contains: search, mode: 'insensitive' } },
      { namaBarang: { contains: search, mode: 'insensitive' } },
    ],
  };
}

/**
 * Normalisasi groupBy jenis ke object lengkap (default 0).
 *
 * @param {Array<{ jenis: string, _count: { _all: number }, _sum: { perubahan: number | null } }>} groups
 */
function mapMutasiByJenis(groups) {
  /** @type {Record<string, { count: number, totalChange: number }>} */
  const byJenis = {};

  for (const jenis of JENIS_LOG_STOK_ALL) {
    byJenis[jenis] = { count: 0, totalChange: 0 };
  }

  for (const row of groups) {
    byJenis[row.jenis] = {
      count: row._count._all,
      totalChange: row._sum.perubahan ?? 0,
    };
  }

  return byJenis;
}

/**
 * Gabungkan groupBy (barangId, jenis) menjadi agregat per barang, dipecah per jenis.
 *
 * @param {Array<{ barangId: string, jenis: string, _sum: { perubahan: number | null } }>} groups
 */
function mapMutasiPerBarang(groups) {
  /** @type {Map<string, { restock: number, penyesuaian: number, permintaan: number, netChange: number }>} */
  const byBarang = new Map();

  for (const row of groups) {
    const change = row._sum.perubahan ?? 0;
    const current = byBarang.get(row.barangId) ?? {
      restock: 0,
      penyesuaian: 0,
      permintaan: 0,
      netChange: 0,
    };

    if (row.jenis === 'RESTOCK') {
      current.restock += change;
    } else if (row.jenis === 'PENYESUAIAN') {
      current.penyesuaian += change;
    } else if (row.jenis === 'PERMINTAAN_DISETUJUI') {
      current.permintaan += Math.abs(change);
    }

    current.netChange += change;
    byBarang.set(row.barangId, current);
  }

  return byBarang;
}

// =============================================================
// Public API -- Laporan pengeluaran (Step 6.4)
// =============================================================

/**
 * Laporan pengeluaran stok per barang (grain barang, L7=A).
 *
 * Sumber: log_stok PERMINTAAN_DISETUJUI (stok keluar saat approve).
 * Filter: createdAt dalam periode [from, to].
 *
 * @param {{ from: Date, to: Date }} period
 * @returns {Promise<{
 *   period: { from: string, to: string },
 *   summary: { totalBarang: number, totalUnitKeluar: number },
 *   items: Array<{
 *     barangId: string,
 *     kodeBarang: string,
 *     namaBarang: string,
 *     satuan: string,
 *     kategori: string | null,
 *     totalKeluar: number,
 *   }>,
 * }>}
 */
export async function getLaporanPengeluaran(period) {
  const { from, to } = period;

  const groups = await prisma.logStok.groupBy({
    by: ['barangId'],
    where: {
      jenis: 'PERMINTAAN_DISETUJUI',
      createdAt: { gte: from, lte: to },
    },
    _sum: { perubahan: true },
  });

  if (groups.length === 0) {
    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      summary: { totalBarang: 0, totalUnitKeluar: 0 },
      items: [],
    };
  }

  const ranked = groups
    .map((row) => ({ barangId: row.barangId, totalKeluar: Math.abs(row._sum.perubahan ?? 0) }))
    .sort((a, b) => b.totalKeluar - a.totalKeluar);

  const barangRows = await prisma.barang.findMany({
    where: { id: { in: ranked.map((row) => row.barangId) } },
    select: { id: true, kodeBarang: true, namaBarang: true, satuan: true, kategori: true },
  });

  const barangById = new Map(barangRows.map((row) => [row.id, row]));

  const items = ranked.map((row) => {
    const barang = barangById.get(row.barangId);
    return {
      barangId:    row.barangId,
      kodeBarang:  barang?.kodeBarang  ?? '',
      namaBarang:  barang?.namaBarang  ?? '',
      satuan:      barang?.satuan      ?? '',
      kategori:    barang?.kategori    ?? null,
      totalKeluar: row.totalKeluar,
    };
  });

  const totalUnitKeluar = items.reduce((sum, row) => sum + row.totalKeluar, 0);

  return {
    period: { from: from.toISOString(), to: to.toISOString() },
    summary: { totalBarang: items.length, totalUnitKeluar },
    items,
  };
}

// =============================================================
// Public API -- Laporan stok snapshot (Step 6.5)
// =============================================================

/**
 * Laporan posisi stok saat ini (snapshot semua barang, L8=A).
 *
 * @param {{ search?: string }} query
 * @returns {Promise<{
 *   generatedAt: string,
 *   summary: { totalBarang: number, totalUnit: number, lowStockCount: number },
 *   items: Array<{
 *     barangId: string,
 *     kodeBarang: string,
 *     namaBarang: string,
 *     satuan: string,
 *     stok: number,
 *     stokMinimum: number,
 *     isLowStock: boolean,
 *   }>,
 * }>}
 */
export async function getLaporanStokSnapshot(query = {}) {
  const { search } = query;
  const where = buildBarangSearchWhere(search);

  const rows = await prisma.barang.findMany({
    where,
    select: {
      id: true,
      kodeBarang: true,
      namaBarang: true,
      satuan: true,
      kategori: true,
      stok: true,
      stokMinimum: true,
    },
    orderBy: { kodeBarang: 'asc' },
  });

  const items = rows.map((row) => ({
    barangId: row.id,
    kodeBarang: row.kodeBarang,
    namaBarang: row.namaBarang,
    satuan: row.satuan,
    kategori: row.kategori ?? null,
    stok: row.stok,
    stokMinimum: row.stokMinimum,
    isLowStock: row.stok <= row.stokMinimum,
  }));

  const totalUnit = items.reduce((sum, row) => sum + row.stok, 0);
  const lowStockCount = items.filter((row) => row.isLowStock).length;

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalBarang: items.length,
      totalUnit,
      lowStockCount,
    },
    items,
  };
}

// =============================================================
// Public API -- Laporan stok mutasi (Step 6.5)
// =============================================================

/**
 * Laporan mutasi stok per periode (L8=B via endpoint mutasi).
 *
 * Sumber: log_stok semua jenis, filter createdAt.
 *
 * @param {{ from: Date, to: Date }} period
 * @returns {Promise<{
 *   period: { from: string, to: string },
 *   summary: {
 *     totalLog: number,
 *     byJenis: Record<string, { count: number, totalChange: number }>,
 *   },
 *   items: Array<{
 *     barangId: string,
 *     kodeBarang: string,
 *     namaBarang: string,
 *     satuan: string,
 *     restock: number,
 *     penyesuaian: number,
 *     permintaan: number,
 *     netChange: number,
 *   }>,
 * }>}
 */
export async function getLaporanStokMutasi(period) {
  const { from, to } = period;
  const createdAtFilter = { gte: from, lte: to };

  const [jenisGroups, totalLog, logEntries] = await Promise.all([
    prisma.logStok.groupBy({
      by: ['jenis'],
      where: { createdAt: createdAtFilter },
      _count: { _all: true },
      _sum: { perubahan: true },
    }),
    prisma.logStok.count({ where: { createdAt: createdAtFilter } }),
    prisma.logStok.findMany({
      where: { createdAt: createdAtFilter },
      include: {
        barang: { select: { kodeBarang: true, namaBarang: true, satuan: true } },
        admin:  { select: { nama: true, divisi: true } },
      },
      orderBy: [{ createdAt: 'asc' }],
    }),
  ]);

  // Resolve referensiId ke label yang readable secara batch
  const permintaanIds = logEntries
    .filter((l) => l.jenis === 'PERMINTAAN_DISETUJUI' && l.referensiId)
    .map((l) => l.referensiId);

  const stokMasukIds = logEntries
    .filter((l) => l.jenis === 'RESTOCK' && l.referensiId)
    .map((l) => l.referensiId);

  const [permintaanRows, stokMasukRows] = await Promise.all([
    permintaanIds.length
      ? prisma.permintaan.findMany({
          where: { id: { in: permintaanIds } },
          select: {
            id: true,
            kodePermintaan: true,
            peminta: { select: { nama: true, divisi: true } },
            tugas:   { select: { petugas: { select: { nama: true } } } },
          },
        })
      : [],
    stokMasukIds.length
      ? prisma.stokMasuk.findMany({
          where: { id: { in: stokMasukIds } },
          select: { id: true, kodeRestock: true, sumber: true },
        })
      : [],
  ]);

  const permintaanMap = new Map(permintaanRows.map((r) => [r.id, {
    kodePermintaan: r.kodePermintaan,
    namaPeminta:    r.peminta?.nama   ?? null,
    divisiPeminta:  r.peminta?.divisi ?? null,
    namaPetugas:    r.tugas?.petugas?.nama ?? null,
  }]));
  const stokMasukMap  = new Map(stokMasukRows.map((r)  => [r.id, r.kodeRestock ?? r.sumber]));

  const items = logEntries.map((log) => {
    let noRef = null;
    let namaPeminta   = null;
    let divisiPeminta = null;
    let namaPetugas   = null;

    if (log.jenis === 'PERMINTAAN_DISETUJUI' && log.referensiId) {
      const per = permintaanMap.get(log.referensiId);
      noRef         = per?.kodePermintaan ?? null;
      namaPeminta   = per?.namaPeminta    ?? null;
      divisiPeminta = per?.divisiPeminta  ?? null;
      namaPetugas   = per?.namaPetugas    ?? null;
    } else if (log.jenis === 'RESTOCK' && log.referensiId) {
      noRef = stokMasukMap.get(log.referensiId) ?? null;
    } else if (log.jenis === 'PENYESUAIAN' && log.referensiId?.startsWith('ADJ-')) {
      noRef = log.referensiId;
    }

    return {
      id:           log.id,
      tanggal:      log.createdAt.toISOString(),
      kodeBarang:   log.barang?.kodeBarang ?? '',
      namaBarang:   log.barang?.namaBarang ?? '',
      satuan:       log.barang?.satuan     ?? '',
      jenis:        log.jenis,
      saldoAwal:    log.stokSesudah != null ? log.stokSesudah - log.perubahan : null,
      masuk:        log.perubahan > 0 ? log.perubahan           : 0,
      keluar:       log.perubahan < 0 ? Math.abs(log.perubahan) : 0,
      noRef,
      keterangan:   log.keterangan ?? null,
      namaUser:     log.admin?.nama   ?? '',
      divisi:       log.admin?.divisi ?? '',
      namaPeminta,
      divisiPeminta,
      namaPetugas,
      saldoAkhir:   log.stokSesudah,
    };
  });

  return {
    period: {
      from: from.toISOString(),
      to:   to.toISOString(),
    },
    summary: {
      totalLog,
      byJenis: mapMutasiByJenis(jenisGroups),
    },
    items,
  };
}
