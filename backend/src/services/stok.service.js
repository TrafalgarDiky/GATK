/**
 * src/services/stok.service.js
 *
 * Business logic untuk manajemen stok (Phase 3.3).
 * Controller hanya jadi tukang oper HTTP <-> service.
 *
 * Konvensi error:
 *   - Validasi query/body -> Zod di controller, service ASUMSI input bersih.
 *   - Operational error   -> throw AppError (ditangkap error-handler.js).
 *   - DB constraint       -> biarkan Prisma error bubble (P2002/P2003 dst).
 *
 * Konvensi mutasi stok:
 *   - Wajib prisma.$transaction (update barang.stok + insert audit).
 *   - stok_masuk & log_stok immutable (INSERT only).
 */

import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';

// =============================================================
// Internal helpers -- kode restock
// =============================================================

/** Percobaan maksimal bila kode restock bentrok karena restock bersamaan. */
const KODE_RESTOCK_MAX_ATTEMPTS = 3;

/**
 * Generate kode restock berikutnya: RS-YYYY-NNN.
 *
 * Nomor = nomor TERBESAR yang sudah ada di tahun itu + 1 (bukan COUNT baris),
 * agar tidak bentrok bila ada baris stok_masuk yang pernah dihapus.
 * Nomor dibandingkan sebagai angka supaya tetap benar setelah melewati 999.
 *
 * @param {Prisma.TransactionClient} tx
 * @returns {Promise<string>}
 */
async function generateKodeRestock(tx) {
  const tahun = new Date().getFullYear();
  const prefix = `RS-${tahun}-`;

  const [{ maxNo }] = await tx.$queryRaw`
    SELECT COALESCE(MAX(CAST(split_part(kode_restock, '-', 3) AS INTEGER)), 0)::int AS "maxNo"
    FROM stok_masuk
    WHERE kode_restock LIKE ${`${prefix}%`}
      AND split_part(kode_restock, '-', 3) ~ '^[0-9]+$'
  `;

  return `${prefix}${String(maxNo + 1).padStart(3, '0')}`;
}

/**
 * True bila error adalah unique violation pada kolom kode_restock.
 *
 * @param {unknown} err
 */
function isKodeRestockConflict(err) {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
    return false;
  }
  const target = err.meta?.target;
  const targets = Array.isArray(target) ? target : [String(target ?? '')];
  return targets.some((t) => /kode_?restock/i.test(String(t)));
}

// =============================================================
// Internal helpers -- response shaping
// =============================================================

/**
 * Shape aman record stok_masuk untuk response API.
 *
 * @param {import('@prisma/client').StokMasuk} record
 */
export function toSafeStokMasuk(record) {
  if (!record) return null;

  return {
    id: record.id,
    kodeRestock: record.kodeRestock ?? null,
    barangId: record.barangId,
    jumlahMasuk: record.jumlahMasuk,
    sumber: record.sumber,
    tanggal: record.tanggal,
    adminId: record.adminId,
    createdAt: record.createdAt,
  };
}

/**
 * Shape aman record log_stok untuk response API.
 *
 * @param {import('@prisma/client').LogStok} record
 */
export function toSafeLogStok(record) {
  if (!record) return null;

  return {
    id: record.id,
    barangId: record.barangId,
    perubahan: record.perubahan,
    stokSesudah: record.stokSesudah ?? null,
    jenis: record.jenis,
    referensiId: record.referensiId,
    referensiLabel: record.referensiLabel ?? null,
    keterangan: record.keterangan,
    adminId: record.adminId,
    // Relations (populated when listStokLog includes them)
    barang: record.barang ?? null,
    admin: record.admin ?? null,
    createdAt: record.createdAt,
  };
}

/**
 * Meta pagination standar Phase 3.3 (mirror barang).
 *
 * @param {{ page: number, limit: number, total: number }} params
 */
function buildListMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

/**
 * Build WHERE clause Prisma untuk filter list log stok.
 *
 * @param {{
 *   barangId?: string,
 *   jenis?: 'RESTOCK' | 'PENYESUAIAN' | 'PERMINTAAN_DISETUJUI',
 *   from?: Date,
 *   to?: Date,
 * }} filters
 * @returns {import('@prisma/client').Prisma.LogStokWhereInput}
 */
function buildLogStokWhere({ barangId, jenis, search, from, to }) {
  /** @type {import('@prisma/client').Prisma.LogStokWhereInput} */
  const where = {};

  if (barangId) where.barangId = barangId;
  if (jenis) where.jenis = jenis;

  if (search) {
    where.OR = [
      { barang: { kodeBarang: { contains: search, mode: 'insensitive' } } },
      { barang: { namaBarang: { contains: search, mode: 'insensitive' } } },
      { referensiId: { contains: search, mode: 'insensitive' } },
      { keterangan:  { contains: search, mode: 'insensitive' } },
    ];
  }

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = from;
    if (to) where.createdAt.lte = to;
  }

  return where;
}

/**
 * Build WHERE clause Prisma untuk filter list stok masuk.
 *
 * @param {{
 *   barangId?: string,
 *   from?: Date,
 *   to?: Date,
 * }} filters
 * @returns {import('@prisma/client').Prisma.StokMasukWhereInput}
 */
function buildStokMasukWhere({ barangId, from, to }) {
  /** @type {import('@prisma/client').Prisma.StokMasukWhereInput} */
  const where = {};

  if (barangId) where.barangId = barangId;

  if (from || to) {
    where.tanggal = {};
    if (from) where.tanggal.gte = from;
    if (to) where.tanggal.lte = to;
  }

  return where;
}

// =============================================================
// Public API -- Restock (Step 3.3.1)
// =============================================================

/**
 * Restock barang: tambah stok + catat stok_masuk + log_stok (1 transaction).
 *
 * Flow locked:
 *   1. validasi barang exists
 *   2. barang.stok += jumlahMasuk
 *   3. INSERT stok_masuk
 *   4. INSERT log_stok (jenis RESTOCK, perubahan positif, referensiId = stokMasuk.id)
 *
 * @param {string} adminId - ID admin dari req.user.id (route layer)
 * @param {{
 *   barangId: string,
 *   jumlahMasuk: number,
 *   sumber: string,
 *   tanggal: Date,
 * }} data
 * @returns {Promise<{
 *   stokMasuk: NonNullable<ReturnType<typeof toSafeStokMasuk>>,
 *   barang: { id: string, kodeBarang: string, stok: number },
 *   logStok: NonNullable<ReturnType<typeof toSafeLogStok>>,
 * }>}
 * @throws {AppError} 404 BARANG_NOT_FOUND
 */
export async function restockBarang(adminId, data) {
  // Retry seluruh transaksi bila kode restock bentrok (dua restock bersamaan
  // membaca nomor terbesar yang sama). Transaksi yang gagal sudah di-rollback,
  // jadi stok tidak pernah bertambah dua kali.
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await restockBarangOnce(adminId, data);
    } catch (err) {
      if (attempt < KODE_RESTOCK_MAX_ATTEMPTS && isKodeRestockConflict(err)) continue;
      throw err;
    }
  }
}

/**
 * Satu percobaan restock dalam satu transaksi.
 *
 * @param {string} adminId
 * @param {{ barangId: string, jumlahMasuk: number, sumber: string, tanggal: Date }} data
 */
async function restockBarangOnce(adminId, data) {
  return prisma.$transaction(async (tx) => {
    const barang = await tx.barang.findUnique({
      where: { id: data.barangId },
      select: { id: true, kodeBarang: true, stok: true },
    });

    if (!barang) {
      throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
    }

    const stokBaru = barang.stok + data.jumlahMasuk;

    const updatedBarang = await tx.barang.update({
      where: { id: data.barangId },
      data: { stok: stokBaru },
      select: { id: true, kodeBarang: true, stok: true },
    });

    const kodeRestock = await generateKodeRestock(tx);

    const stokMasuk = await tx.stokMasuk.create({
      data: {
        kodeRestock,
        barangId: data.barangId,
        jumlahMasuk: data.jumlahMasuk,
        sumber: data.sumber,
        tanggal: data.tanggal,
        adminId,
      },
    });

    const logStok = await tx.logStok.create({
      data: {
        barangId: data.barangId,
        perubahan: data.jumlahMasuk,
        stokSesudah: stokBaru,
        jenis: 'RESTOCK',
        referensiId: stokMasuk.id,
        adminId,
      },
    });

    return {
      stokMasuk: toSafeStokMasuk(stokMasuk),
      barang: {
        id: updatedBarang.id,
        kodeBarang: updatedBarang.kodeBarang,
        stok: updatedBarang.stok,
      },
      logStok: toSafeLogStok(logStok),
    };
  });
}

// =============================================================
// Public API -- Penyesuaian (Step 3.3.3)
// =============================================================

/**
 * Penyesuaian stok manual: update barang.stok + catat log_stok (1 transaction).
 *
 * Flow locked:
 *   1. validasi barang exists
 *   2. re-check barang.stok + perubahan >= 0
 *   3. barang.stok += perubahan
 *   4. INSERT log_stok (jenis PENYESUAIAN, referensiId null)
 *
 * @param {string} adminId - ID admin dari req.user.id (route layer)
 * @param {{
 *   barangId: string,
 *   perubahan: number,
 *   keterangan: string,
 * }} data
 * @returns {Promise<{
 *   barang: { id: string, kodeBarang: string, stok: number },
 *   logStok: NonNullable<ReturnType<typeof toSafeLogStok>>,
 * }>}
 * @throws {AppError} 404 BARANG_NOT_FOUND
 * @throws {AppError} 409 INSUFFICIENT_STOCK
 */
export async function penyesuaianStok(adminId, data) {
  return prisma.$transaction(async (tx) => {
    const barang = await tx.barang.findUnique({
      where: { id: data.barangId },
      select: { id: true, kodeBarang: true, stok: true },
    });

    if (!barang) {
      throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
    }

    const stokBaru = barang.stok + data.perubahan;
    if (stokBaru < 0) {
      throw new AppError(
        'INSUFFICIENT_STOCK',
        'Stok tidak cukup untuk penyesuaian ini',
        409,
      );
    }

    const updatedBarang = await tx.barang.update({
      where: { id: data.barangId },
      data: { stok: stokBaru },
      select: { id: true, kodeBarang: true, stok: true },
    });

    const logStok = await tx.logStok.create({
      data: {
        barangId: data.barangId,
        perubahan: data.perubahan,
        stokSesudah: stokBaru,
        jenis: 'PENYESUAIAN',
        keterangan: data.keterangan,
        adminId,
      },
    });

    return {
      barang: {
        id: updatedBarang.id,
        kodeBarang: updatedBarang.kodeBarang,
        stok: updatedBarang.stok,
      },
      logStok: toSafeLogStok(logStok),
    };
  });
}

// =============================================================
// Public API -- Read Log (Step 3.3.5)
// =============================================================

/**
 * List log stok dengan pagination dan filter.
 * Sort: createdAt DESC (perubahan terbaru di atas).
 *
 * @param {{
 *   page: number,
 *   limit: number,
 *   barangId?: string,
 *   jenis?: 'RESTOCK' | 'PENYESUAIAN' | 'PERMINTAAN_DISETUJUI',
 *   from?: Date,
 *   to?: Date,
 * }} query
 * @returns {Promise<{
 *   data: NonNullable<ReturnType<typeof toSafeLogStok>>[],
 *   meta: { page: number, limit: number, total: number, totalPages: number },
 * }>}
 */
export async function listStokLog(query) {
  const { page, limit, barangId, jenis, search, from, to } = query;
  const where = buildLogStokWhere({ barangId, jenis, search, from, to });
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.logStok.count({ where }),
    prisma.logStok.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        barang: { select: { kodeBarang: true, namaBarang: true } },
        admin:  { select: { nama: true } },
      },
    }),
  ]);

  // Batch-resolve referensiLabel dari tabel terkait (poly-reference, bukan FK asli)
  const permintaanIds = rows
    .filter(r => r.jenis === 'PERMINTAAN_DISETUJUI' && r.referensiId)
    .map(r => r.referensiId);
  const stokMasukIds = rows
    .filter(r => r.jenis === 'RESTOCK' && r.referensiId)
    .map(r => r.referensiId);

  const [permintaanList, stokMasukList] = await Promise.all([
    permintaanIds.length > 0
      ? prisma.permintaan.findMany({
          where: { id: { in: permintaanIds } },
          select: { id: true, kodePermintaan: true },
        })
      : Promise.resolve([]),
    stokMasukIds.length > 0
      ? prisma.stokMasuk.findMany({
          where: { id: { in: stokMasukIds } },
          select: { id: true, sumber: true },
        })
      : Promise.resolve([]),
  ]);

  const permintaanMap = Object.fromEntries(permintaanList.map(p => [p.id, p.kodePermintaan]));
  const stokMasukMap  = Object.fromEntries(stokMasukList.map(s => [s.id, s.sumber]));

  const enrichedRows = rows.map(row => {
    let referensiLabel = null;
    if (row.jenis === 'PERMINTAAN_DISETUJUI' && row.referensiId) {
      referensiLabel = permintaanMap[row.referensiId] ?? null;
    } else if (row.jenis === 'RESTOCK' && row.referensiId) {
      referensiLabel = stokMasukMap[row.referensiId] ?? null;
    } else if (row.jenis === 'PENYESUAIAN') {
      referensiLabel = row.keterangan ?? null;
    }
    return { ...row, referensiLabel };
  });

  return {
    data: enrichedRows.map((row) => toSafeLogStok(row)),
    meta: buildListMeta({ page, limit, total }),
  };
}

// =============================================================
// Public API -- Read Stok Masuk (Step 3.3.7)
// =============================================================

/**
 * List riwayat restock (stok_masuk) dengan pagination dan filter.
 * Sort: tanggal DESC, createdAt DESC (restock terbaru di atas).
 *
 * @param {{
 *   page: number,
 *   limit: number,
 *   barangId?: string,
 *   from?: Date,
 *   to?: Date,
 * }} query
 * @returns {Promise<{
 *   data: NonNullable<ReturnType<typeof toSafeStokMasuk>>[],
 *   meta: { page: number, limit: number, total: number, totalPages: number },
 * }>}
 */
export async function listStokMasuk(query) {
  const { page, limit, barangId, from, to } = query;
  const where = buildStokMasukWhere({ barangId, from, to });
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.stokMasuk.count({ where }),
    prisma.stokMasuk.findMany({
      where,
      orderBy: [{ tanggal: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
  ]);

  return {
    data: rows.map((row) => toSafeStokMasuk(row)),
    meta: buildListMeta({ page, limit, total }),
  };
}
