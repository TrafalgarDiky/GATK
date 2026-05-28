/**
 * src/controllers/laporan.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/laporan/* (Phase 6).
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import {
  laporanPeriodSchema,
  laporanStokSnapshotSchema,
} from '../validators/laporan.schema.js';
import {
  getLaporanPengeluaran as getLaporanPengeluaranService,
  getLaporanStokSnapshot as getLaporanStokSnapshotService,
  getLaporanStokMutasi as getLaporanStokMutasiService,
} from '../services/laporan.service.js';

/**
 * GET /api/v1/laporan/pengeluaran
 *
 * Query: from?, to? (default bulan kalender UTC)
 * - Sukses: 200 + period, summary, items
 * - 422 VALIDATION_ERROR : from > to / format invalid
 * - 403 FORBIDDEN        : bukan ADMIN / mustChangePassword
 * - 401                  : middleware chain
 */
export const getLaporanPengeluaran = asyncHandler(async (req, res) => {
  const period = laporanPeriodSchema.parse(req.query);
  const data = await getLaporanPengeluaranService(period);

  return sendSuccess(res, { data });
});

/**
 * GET /api/v1/laporan/stok
 *
 * Query: search? (snapshot posisi stok saat ini)
 */
export const getLaporanStok = asyncHandler(async (req, res) => {
  const query = laporanStokSnapshotSchema.parse(req.query);
  const data = await getLaporanStokSnapshotService(query);

  return sendSuccess(res, { data });
});

/**
 * GET /api/v1/laporan/stok/mutasi
 *
 * Query: from?, to? (default bulan kalender UTC)
 */
export const getLaporanStokMutasi = asyncHandler(async (req, res) => {
  const period = laporanPeriodSchema.parse(req.query);
  const data = await getLaporanStokMutasiService(period);

  return sendSuccess(res, { data });
});
