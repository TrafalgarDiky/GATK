/**
 * src/services/barang.service.js
 *
 * Business logic untuk master barang ATK (Phase 3.1).
 * Controller hanya jadi tukang oper HTTP <-> service.
 *
 * Konvensi error:
 *   - Validasi query/body -> Zod di controller, service ASUMSI input bersih.
 *   - Operational error   -> throw AppError (ditangkap error-handler.js).
 *   - DB constraint       -> biarkan Prisma error bubble (P2002/P2003 dst).
 */

import { Prisma } from '@prisma/client';
import fs from 'node:fs/promises';
import path from 'node:path';

import prisma from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import {
  getBarangItemsUploadDir,
  mimeToExtension,
} from '../middlewares/upload-barang-image.js';

// =============================================================
// Internal helpers
// =============================================================

/**
 * Deteksi error delete barang karena masih direferensi (FK Restrict).
 * PostgreSQL RESTRICT -> PrismaClientUnknownRequestError (bukan P2003).
 *
 * @param {unknown} err
 */
function isBarangInUseError(err) {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
    return true;
  }
  if (err instanceof Prisma.PrismaClientUnknownRequestError) {
    return /violates RESTRICT|foreign key constraint/i.test(err.message);
  }
  return false;
}

/**
 * Hapus file gambar lama best-effort (tidak throw kalau gagal).
 *
 * @param {string | null | undefined} gambarUrl - path relatif, mis. items/ATK-001-123.jpg
 */
async function deleteImageBestEffort(gambarUrl) {
  if (!gambarUrl) return;

  try {
    const filePath = path.join(process.cwd(), env.UPLOAD_DIR, gambarUrl);
    await fs.unlink(filePath);
  } catch {
    // best effort -- file mungkin sudah tidak ada
  }
}

/**
 * Hapus file upload sementara best-effort.
 *
 * @param {string | undefined} filePath
 */
async function deleteTempUploadBestEffort(filePath) {
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch {
    // ignore
  }
}

/**
 * Build representasi barang yang aman dikirim ke client (whitelist eksplisit).
 *
 * @param {import('@prisma/client').Barang | null} barang
 * @returns {{
 *   id: string,
 *   kodeBarang: string,
 *   namaBarang: string,
 *   deskripsi: string | null,
 *   satuan: string,
 *   stok: number,
 *   stokMinimum: number,
 *   gambarUrl: string | null,
 *   createdAt: Date,
 *   updatedAt: Date,
 * } | null}
 */
export function toSafeBarang(barang) {
  if (!barang) return null;
  return {
    id: barang.id,
    kodeBarang: barang.kodeBarang,
    namaBarang: barang.namaBarang,
    kategori: barang.kategori,
    deskripsi: barang.deskripsi,
    satuan: barang.satuan,
    stok: barang.stok,
    stokMinimum: barang.stokMinimum,
    gambarUrl: barang.gambarUrl,
    createdAt: barang.createdAt,
    updatedAt: barang.updatedAt,
  };
}

/**
 * WHERE clause Prisma untuk pencarian kode/nama (case-insensitive).
 *
 * @param {string | undefined} search
 * @returns {import('@prisma/client').Prisma.BarangWhereInput | undefined}
 */
function buildSearchWhere(search) {
  if (!search) return undefined;

  return {
    OR: [
      { kodeBarang: { contains: search, mode: 'insensitive' } },
      { namaBarang: { contains: search, mode: 'insensitive' } },
    ],
  };
}

/**
 * Meta pagination standar Phase 3.1.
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
 * SQL fragment pencarian kode/nama untuk query low-stock raw.
 *
 * @param {string | undefined} search
 */
function buildLowStockSearchSql(search) {
  return search
    ? Prisma.sql`AND (kode_barang ILIKE ${`%${search}%`} OR nama_barang ILIKE ${`%${search}%`})`
    : Prisma.empty;
}

/**
 * Hitung total barang low-stock (stok <= stok_minimum).
 *
 * @param {string | undefined} search
 */
export async function countLowStockBarang(search) {
  const searchSql = buildLowStockSearchSql(search);
  const countRows = await prisma.$queryRaw`
    SELECT COUNT(*)::int AS count
    FROM barang
    WHERE stok <= stok_minimum
    ${searchSql}
  `;
  return countRows[0]?.count ?? 0;
}

/**
 * Query barang low-stock (stok <= stok_minimum) via raw SQL.
 * Sort: stok ASC, kode_barang ASC.
 *
 * @param {{ search?: string, limit?: number, offset?: number }} [options]
 * @returns {Promise<Array<import('@prisma/client').Barang>>}
 */
async function queryLowStockBarangRows({ search, limit, offset } = {}) {
  const searchSql = buildLowStockSearchSql(search);
  const paginationSql =
    limit !== undefined
      ? Prisma.sql`LIMIT ${limit} OFFSET ${offset ?? 0}`
      : Prisma.empty;

  return prisma.$queryRaw`
    SELECT
      id_barang AS id,
      kode_barang AS "kodeBarang",
      nama_barang AS "namaBarang",
      deskripsi,
      satuan,
      stok,
      stok_minimum AS "stokMinimum",
      gambar_url AS "gambarUrl",
      created_at AS "createdAt",
      updated_at AS "updatedAt"
    FROM barang
    WHERE stok <= stok_minimum
    ${searchSql}
    ORDER BY stok ASC, kode_barang ASC
    ${paginationSql}
  `;
}

/**
 * List barang low-stock dengan pagination (dipakai listBarang lowStock=true).
 *
 * @param {{ page: number, limit: number, search?: string }} query
 */
async function listBarangLowStock({ page, limit, search }) {
  const skip = (page - 1) * limit;
  const [total, rows] = await Promise.all([
    countLowStockBarang(search),
    queryLowStockBarangRows({ search, limit, offset: skip }),
  ]);

  return {
    data: rows.map(toSafeBarang),
    meta: buildListMeta({ page, limit, total }),
  };
}

// =============================================================
// Public API -- Read (Step 3.1.1a)
// =============================================================

/**
 * List barang dengan pagination, search, dan filter lowStock.
 *
 * @param {{ page: number, limit: number, search?: string, lowStock: boolean }} query
 * @returns {Promise<{
 *   data: NonNullable<ReturnType<typeof toSafeBarang>>[],
 *   meta: { page: number, limit: number, total: number, totalPages: number },
 * }>}
 */
export async function listBarang(query) {
  const { page, limit, search, lowStock } = query;

  if (lowStock) {
    return listBarangLowStock({ page, limit, search });
  }

  const where = buildSearchWhere(search);
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.barang.count({ where }),
    prisma.barang.findMany({
      where,
      orderBy: { kodeBarang: 'asc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    data: rows.map(toSafeBarang),
    meta: buildListMeta({ page, limit, total }),
  };
}

/**
 * Detail barang by id.
 *
 * @param {string} id
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeBarang>>>}
 * @throws {AppError} 404 BARANG_NOT_FOUND
 */
export async function getBarangById(id) {
  const barang = await prisma.barang.findUnique({ where: { id } });

  if (!barang) {
    throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
  }

  return toSafeBarang(barang);
}

// =============================================================
// Public API -- Low stock dashboard (Step 3.1.4)
// =============================================================

/**
 * Semua barang low-stock untuk widget dashboard admin (tanpa pagination).
 *
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeBarang>>[]>}
 */
export async function getLowStockBarang() {
  const rows = await queryLowStockBarangRows();
  return rows.map(toSafeBarang);
}

// =============================================================
// Public API -- Create (Step 3.1.2a)
// =============================================================

/**
 * Buat barang baru (master data).
 *
 * Policy locked:
 *   - stok awal boleh di-set saat create (default 0 dari schema)
 *   - kodeBarang unique -> Prisma P2002 bubble ke error-handler (409 DUPLICATE_ENTRY)
 *
 * @param {{
 *   kodeBarang: string,
 *   namaBarang: string,
 *   deskripsi?: string,
 *   satuan: string,
 *   stok: number,
 *   stokMinimum: number,
 * }} data
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeBarang>>>}
 */
export async function createBarang(data) {
  const barang = await prisma.barang.create({
    data: {
      kodeBarang: data.kodeBarang,
      namaBarang: data.namaBarang,
      kategori: data.kategori ?? null,
      deskripsi: data.deskripsi ?? null,
      satuan: data.satuan,
      stok: data.stok,
      stokMinimum: data.stokMinimum,
    },
  });

  return toSafeBarang(barang);
}

// =============================================================
// Public API -- Update & Delete (Step 3.1.3a)
// =============================================================

/**
 * Update metadata barang (partial). kodeBarang & stok immutable via PATCH.
 *
 * @param {string} id
 * @param {{
 *   namaBarang?: string,
 *   deskripsi?: string,
 *   satuan?: string,
 *   stokMinimum?: number,
 * }} data
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeBarang>>>}
 * @throws {AppError} 404 BARANG_NOT_FOUND
 */
export async function updateBarang(id, data) {
  const existing = await prisma.barang.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
  }

  /** @type {import('@prisma/client').Prisma.BarangUpdateInput} */
  const updatePayload = {};
  if (data.namaBarang !== undefined) updatePayload.namaBarang = data.namaBarang;
  if (data.kategori !== undefined) updatePayload.kategori = data.kategori ?? null;
  if (data.deskripsi !== undefined) updatePayload.deskripsi = data.deskripsi ?? null;
  if (data.satuan !== undefined) updatePayload.satuan = data.satuan;
  if (data.stokMinimum !== undefined) updatePayload.stokMinimum = data.stokMinimum;

  const barang = await prisma.barang.update({
    where: { id },
    data: updatePayload,
  });

  return toSafeBarang(barang);
}

/**
 * Hapus barang (hard delete). Gagal jika masih direferensi child table (Restrict).
 *
 * @param {string} id
 * @returns {Promise<void>}
 * @throws {AppError} 404 BARANG_NOT_FOUND
 * @throws {AppError} 409 BARANG_IN_USE -- Prisma P2003 on delete
 */
export async function deleteBarang(id) {
  const existing = await prisma.barang.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
  }

  try {
    await prisma.barang.delete({ where: { id } });
  } catch (err) {
    if (isBarangInUseError(err)) {
      throw new AppError(
        'BARANG_IN_USE',
        'Barang tidak dapat dihapus karena masih direferensi.',
        409,
      );
    }
    throw err;
  }
}

// =============================================================
// Public API -- Upload image (Step 3.1.5)
// =============================================================

/**
 * Upload / replace gambar barang.
 *
 * @param {string} id
 * @param {Express.Multer.File} file - req.file dari multer
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeBarang>>>}
 * @throws {AppError} 404 BARANG_NOT_FOUND
 */
export async function uploadBarangImage(id, file) {
  const barang = await prisma.barang.findUnique({ where: { id } });
  if (!barang) {
    await deleteTempUploadBestEffort(file.path);
    throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
  }

  const itemsDir = getBarangItemsUploadDir();
  const ext = mimeToExtension(file.mimetype);
  const filename = `${barang.kodeBarang}-${Date.now()}.${ext}`;
  const finalPath = path.join(itemsDir, filename);
  const gambarUrl = `items/${filename}`;
  const oldGambarUrl = barang.gambarUrl;

  await fs.rename(file.path, finalPath);

  const updated = await prisma.barang.update({
    where: { id },
    data: { gambarUrl },
  });

  if (oldGambarUrl) {
    await deleteImageBestEffort(oldGambarUrl);
  }

  return toSafeBarang(updated);
}
