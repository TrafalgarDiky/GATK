/**
 * src/controllers/barang.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/barang/* (Phase 3.1).
 * Controller tipis: parse input -> service -> sendSuccess.
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import { listBarangSchema, createBarangSchema, updateBarangSchema } from '../validators/barang.schema.js';
import {
  listBarang as listBarangService,
  getBarangById as getBarangByIdService,
  getLowStockBarang as getLowStockBarangService,
  createBarang as createBarangService,
  updateBarang as updateBarangService,
  deleteBarang as deleteBarangService,
  uploadBarangImage as uploadBarangImageService,
} from '../services/barang.service.js';
import { AppError } from '../utils/app-error.js';

/**
 * GET /api/v1/barang
 *
 * Query: page, limit, search, lowStock
 * - Sukses: 200 OK + { data: [...], meta: { page, limit, total, totalPages } }
 * - 422 VALIDATION_ERROR : query invalid
 * - 401 / 403 : middleware chain
 */
export const listBarang = asyncHandler(async (req, res) => {
  const query = listBarangSchema.parse(req.query);
  const result = await listBarangService(query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/barang/low-stock
 *
 * Semua barang dengan stok <= stokMinimum (ADMIN only, tanpa pagination).
 * - Sukses: 200 OK + data: [...] (boleh kosong)
 * - 403 FORBIDDEN : bukan ADMIN
 */
export const getLowStockBarang = asyncHandler(async (_req, res) => {
  const data = await getLowStockBarangService();

  return sendSuccess(res, {
    status: 200,
    data,
  });
});

/**
 * GET /api/v1/barang/:id
 *
 * - Sukses: 200 OK + barang safe
 * - 404 BARANG_NOT_FOUND : id tidak ada
 * - 401 / 403 : middleware chain
 */
export const getBarangById = asyncHandler(async (req, res) => {
  const barang = await getBarangByIdService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    data: barang,
  });
});

/**
 * POST /api/v1/barang
 *
 * Body: kodeBarang, namaBarang, satuan, deskripsi?, stok?, stokMinimum?
 * - Sukses: 201 Created + barang safe
 * - 422 VALIDATION_ERROR : body invalid
 * - 409 DUPLICATE_ENTRY  : kodeBarang sudah ada (Prisma P2002)
 * - 403 FORBIDDEN        : bukan ADMIN
 * - 401 / 403            : middleware chain
 */
export const createBarang = asyncHandler(async (req, res) => {
  const data = createBarangSchema.parse(req.body);
  const barang = await createBarangService(data);

  return sendSuccess(res, {
    status: 201,
    data: barang,
  });
});

/**
 * PATCH /api/v1/barang/:id
 *
 * Body (partial): namaBarang?, deskripsi?, satuan?, stokMinimum?
 * - Sukses: 200 OK + barang safe
 * - 422 VALIDATION_ERROR : body kosong / invalid
 * - 404 BARANG_NOT_FOUND : id tidak ada
 * - 403 FORBIDDEN        : bukan ADMIN
 */
export const updateBarang = asyncHandler(async (req, res) => {
  const data = updateBarangSchema.parse(req.body);
  const barang = await updateBarangService(req.params.id, data);

  return sendSuccess(res, {
    status: 200,
    data: barang,
  });
});

/**
 * DELETE /api/v1/barang/:id
 *
 * - Sukses: 200 OK + message konfirmasi
 * - 404 BARANG_NOT_FOUND : id tidak ada
 * - 409 BARANG_IN_USE    : masih direferensi
 * - 403 FORBIDDEN        : bukan ADMIN
 */
export const deleteBarang = asyncHandler(async (req, res) => {
  await deleteBarangService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    message: 'Barang berhasil dihapus.',
  });
});

/**
 * POST /api/v1/barang/:id/image
 *
 * multipart/form-data field: image
 * - Sukses: 200 OK + barang safe (gambarUrl updated)
 * - 422 VALIDATION_ERROR : file missing / mime invalid
 * - 413 PAYLOAD_TOO_LARGE : file terlalu besar
 * - 404 BARANG_NOT_FOUND : id tidak ada
 * - 403 FORBIDDEN        : bukan ADMIN
 */
export const uploadBarangImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('VALIDATION_ERROR', 'File image wajib diupload', 422);
  }

  const barang = await uploadBarangImageService(req.params.id, req.file);

  return sendSuccess(res, {
    status: 200,
    data: barang,
  });
});
