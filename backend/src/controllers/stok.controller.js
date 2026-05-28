/**
 * src/controllers/stok.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/stok/* (Phase 3.3).
 * Controller tipis: parse input -> service -> sendSuccess.
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import { stokMasukSchema, stokPenyesuaianSchema, listStokLogSchema, listStokMasukSchema } from '../validators/stok.schema.js';
import {
  restockBarang as restockBarangService,
  penyesuaianStok as penyesuaianStokService,
  listStokLog as listStokLogService,
  listStokMasuk as listStokMasukService,
} from '../services/stok.service.js';

/**
 * POST /api/v1/stok/masuk
 *
 * Body: barangId, jumlahMasuk, sumber, tanggal
 * - Sukses: 201 Created + { stokMasuk, barang, logStok }
 * - 422 VALIDATION_ERROR : body invalid
 * - 404 BARANG_NOT_FOUND : barangId tidak ada
 * - 403 FORBIDDEN        : bukan ADMIN / mustChangePassword
 * - 401                  : middleware chain
 */
export const restockBarang = asyncHandler(async (req, res) => {
  const data = stokMasukSchema.parse(req.body);
  const result = await restockBarangService(req.user.id, data);

  return sendSuccess(res, {
    status: 201,
    data: result,
    message: 'Stok berhasil ditambahkan.',
  });
});

/**
 * POST /api/v1/stok/penyesuaian
 *
 * Body: barangId, perubahan, keterangan
 * - Sukses: 201 Created + { barang, logStok }
 * - 422 VALIDATION_ERROR : body invalid (perubahan=0, keterangan kosong, dll)
 * - 404 BARANG_NOT_FOUND : barangId tidak ada
 * - 409 INSUFFICIENT_STOCK : stok akan negatif setelah penyesuaian
 * - 403 FORBIDDEN        : bukan ADMIN / mustChangePassword
 * - 401                  : middleware chain
 */
export const penyesuaianStok = asyncHandler(async (req, res) => {
  const data = stokPenyesuaianSchema.parse(req.body);
  const result = await penyesuaianStokService(req.user.id, data);

  return sendSuccess(res, {
    status: 201,
    data: result,
    message: 'Penyesuaian stok berhasil dicatat.',
  });
});

/**
 * GET /api/v1/stok/log
 *
 * Query: page, limit, barangId?, jenis?, from?, to?
 * - Sukses: 200 OK + { data: [...], meta: { page, limit, total, totalPages } }
 * - 422 VALIDATION_ERROR : query invalid
 * - 403 FORBIDDEN        : bukan ADMIN / mustChangePassword
 * - 401                  : middleware chain
 */
export const listStokLog = asyncHandler(async (req, res) => {
  const query = listStokLogSchema.parse(req.query);
  const result = await listStokLogService(query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/stok/masuk
 *
 * Query: page, limit, barangId?, from?, to?
 * - Sukses: 200 OK + { data: [...], meta: { page, limit, total, totalPages } }
 * - 422 VALIDATION_ERROR : query invalid
 * - 403 FORBIDDEN        : bukan ADMIN / mustChangePassword
 * - 401                  : middleware chain
 */
export const getStokMasuk = asyncHandler(async (req, res) => {
  const query = listStokMasukSchema.parse(req.query);
  const result = await listStokMasukService(query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});
