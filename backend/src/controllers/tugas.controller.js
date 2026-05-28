/**
 * src/controllers/tugas.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/tugas/* (Phase 5).
 * Controller tipis: parse input -> service -> sendSuccess.
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import {
  listTugasSchema,
  listTugasMonitoringSchema,
} from '../validators/tugas.schema.js';
import {
  listAvailableTugas as listAvailableTugasService,
  listMyTugas as listMyTugasService,
  listHistoryTugas as listHistoryTugasService,
  listMonitoringTugas as listMonitoringTugasService,
  getTugasById as getTugasByIdService,
  takeTugas as takeTugasService,
  releaseTugas as releaseTugasService,
  startDeliverTugas as startDeliverTugasService,
  completeTugas as completeTugasService,
} from '../services/tugas.service.js';

/** Scope read dari JWT (detail: PETUGAS + ADMIN). */
function readScope(req) {
  return { callerId: req.user.id, role: req.user.role };
}

/**
 * GET /api/v1/tugas/available
 *
 * Query: page, limit
 * - Sukses: 200 OK + { items, meta }
 * - 403 FORBIDDEN : bukan PETUGAS
 */
export const listAvailableTugas = asyncHandler(async (req, res) => {
  const query = listTugasSchema.parse(req.query);
  const result = await listAvailableTugasService(query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/tugas/me
 *
 * Query: page, limit
 * - Sukses: 200 OK + tugas aktif milik petugas
 * - 403 FORBIDDEN : bukan PETUGAS
 */
export const listMyTugas = asyncHandler(async (req, res) => {
  const query = listTugasSchema.parse(req.query);
  const result = await listMyTugasService(req.user.id, query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/tugas/history
 *
 * - Sukses: 200 OK + riwayat SELESAI milik petugas
 * - 403 FORBIDDEN : bukan PETUGAS
 */
export const listHistoryTugas = asyncHandler(async (req, res) => {
  const query = listTugasSchema.parse(req.query);
  const result = await listHistoryTugasService(req.user.id, query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/tugas/monitoring
 *
 * Query: page, limit, search, status
 * - Sukses: 200 OK + semua tugas (ADMIN)
 * - 403 FORBIDDEN : bukan ADMIN
 */
export const listMonitoringTugas = asyncHandler(async (req, res) => {
  const query = listTugasMonitoringSchema.parse(req.query);
  const result = await listMonitoringTugasService(query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/tugas/:id
 *
 * - Sukses: 200 OK + tugas + permintaan + items
 * - 404 TUGAS_NOT_FOUND
 * - 403 FORBIDDEN : bukan PETUGAS/ADMIN
 */
export const getTugasById = asyncHandler(async (req, res) => {
  const tugas = await getTugasByIdService(req.params.id, readScope(req));

  return sendSuccess(res, {
    status: 200,
    data: tugas,
  });
});

/**
 * POST /api/v1/tugas/:id/take
 *
 * - Sukses: 200 OK + detail tugas (DIAMBIL)
 * - 404 TUGAS_NOT_FOUND
 * - 409 TUGAS_ALREADY_TAKEN
 * - 422 INVALID_STATUS_TRANSITION
 * - 403 FORBIDDEN : bukan PETUGAS
 */
export const takeTugas = asyncHandler(async (req, res) => {
  const tugas = await takeTugasService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: tugas,
  });
});

/**
 * POST /api/v1/tugas/:id/release
 *
 * - Sukses: 200 OK + detail tugas (MENUNGGU, tanpa petugas)
 * - 404 TUGAS_NOT_FOUND
 * - 403 FORBIDDEN : bukan pemilik
 * - 422 INVALID_STATUS_TRANSITION : bukan DIAMBIL
 * - 403 FORBIDDEN : bukan PETUGAS
 */
export const releaseTugas = asyncHandler(async (req, res) => {
  const tugas = await releaseTugasService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: tugas,
  });
});

/**
 * POST /api/v1/tugas/:id/start-deliver
 *
 * - Sukses: 200 OK + status SEDANG_DIANTAR
 * - 404 / 403 / 422
 */
export const startDeliverTugas = asyncHandler(async (req, res) => {
  const tugas = await startDeliverTugasService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: tugas,
  });
});

/**
 * POST /api/v1/tugas/:id/complete
 *
 * - Sukses: 200 OK + tugas SELESAI + permintaan SELESAI
 * - Stok TIDAK berubah
 * - 404 / 403 / 422
 */
export const completeTugas = asyncHandler(async (req, res) => {
  const tugas = await completeTugasService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: tugas,
  });
});
