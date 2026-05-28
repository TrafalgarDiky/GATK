/**
 * src/controllers/permintaan.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/permintaan/* (Phase 4).
 * Controller tipis: parse input -> service -> sendSuccess.
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import {
  createPermintaanSchema,
  listPermintaanSchema,
  rejectPermintaanSchema,
} from '../validators/permintaan.schema.js';
import {
  createPermintaan as createPermintaanService,
  listPermintaan as listPermintaanService,
  getPermintaanById as getPermintaanByIdService,
  cancelPermintaan as cancelPermintaanService,
  lockPermintaan as lockPermintaanService,
  unlockPermintaan as unlockPermintaanService,
  approvePermintaan as approvePermintaanService,
  rejectPermintaan as rejectPermintaanService,
} from '../services/permintaan.service.js';

/** Scope read dari JWT untuk filter STAFF vs ADMIN. */
function readScope(req) {
  return { callerId: req.user.id, role: req.user.role };
}

/**
 * GET /api/v1/permintaan
 *
 * Query: page, limit, search, status
 * - Sukses: 200 OK + { items: [...], meta }
 * - 422 VALIDATION_ERROR : query invalid
 * - 403 FORBIDDEN : bukan STAFF/ADMIN
 */
export const listPermintaan = asyncHandler(async (req, res) => {
  const query = listPermintaanSchema.parse(req.query);
  const result = await listPermintaanService(query, readScope(req));

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/permintaan/:id
 *
 * - Sukses: 200 OK + permintaan + items + peminta ringkas
 * - 404 PERMINTAAN_NOT_FOUND : tidak ada / bukan milik STAFF
 * - 403 FORBIDDEN : bukan STAFF/ADMIN
 */
export const getPermintaanById = asyncHandler(async (req, res) => {
  const permintaan = await getPermintaanByIdService(req.params.id, readScope(req));

  return sendSuccess(res, {
    status: 200,
    data: permintaan,
  });
});

/**
 * POST /api/v1/permintaan
 *
 * Body: { items: [{ barangId, jumlahDiminta }, ...] }
 * - Sukses: 201 Created + permintaan safe + items
 * - 422 VALIDATION_ERROR : body invalid / duplikat barangId
 * - 404 BARANG_NOT_FOUND   : barangId tidak ada
 * - 409 INSUFFICIENT_STOCK : jumlah > stok saat ini
 * - 403 FORBIDDEN          : bukan STAFF
 */
export const createPermintaan = asyncHandler(async (req, res) => {
  const data = createPermintaanSchema.parse(req.body);
  const permintaan = await createPermintaanService(req.user.id, data);

  return sendSuccess(res, {
    status: 201,
    data: permintaan,
  });
});

/**
 * POST /api/v1/permintaan/:id/cancel
 *
 * - Sukses: 200 OK + message
 * - 404 PERMINTAAN_NOT_FOUND       : tidak ada / bukan milik STAFF
 * - 422 INVALID_STATUS_TRANSITION  : bukan MENUNGGU_ADMIN
 * - 403 FORBIDDEN                  : bukan STAFF
 */
export const cancelPermintaan = asyncHandler(async (req, res) => {
  const result = await cancelPermintaanService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    message: `Permintaan ${result.kodePermintaan} berhasil dibatalkan.`,
  });
});

/**
 * POST /api/v1/permintaan/:id/lock
 *
 * - Sukses: 200 OK + permintaan safe (assignedAdminId + lockedAt terisi)
 * - 404 PERMINTAAN_NOT_FOUND
 * - 422 INVALID_STATUS_TRANSITION
 * - 409 PERMINTAAN_LOCKED_BY_OTHER
 * - 403 FORBIDDEN : bukan ADMIN
 */
export const lockPermintaan = asyncHandler(async (req, res) => {
  const permintaan = await lockPermintaanService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: permintaan,
  });
});

/**
 * DELETE /api/v1/permintaan/:id/lock
 *
 * - Sukses: 200 OK + permintaan safe (lock cleared)
 * - 404 PERMINTAAN_NOT_FOUND
 * - 422 INVALID_STATUS_TRANSITION | PERMINTAAN_NOT_LOCKED
 * - 403 FORBIDDEN : bukan holder saat lock masih aktif
 * - 403 FORBIDDEN : bukan ADMIN
 */
export const unlockPermintaan = asyncHandler(async (req, res) => {
  const permintaan = await unlockPermintaanService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: permintaan,
  });
});

/**
 * POST /api/v1/permintaan/:id/approve
 *
 * - Sukses: 200 OK + permintaan + items + tugas
 * - 404 PERMINTAAN_NOT_FOUND | BARANG_NOT_FOUND
 * - 422 PERMINTAAN_NOT_LOCKED | PERMINTAAN_LOCK_EXPIRED | INVALID_STATUS_TRANSITION
 * - 409 INSUFFICIENT_STOCK
 * - 403 FORBIDDEN : bukan holder lock / bukan ADMIN
 */
export const approvePermintaan = asyncHandler(async (req, res) => {
  const permintaan = await approvePermintaanService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: permintaan,
  });
});

/**
 * POST /api/v1/permintaan/:id/reject
 *
 * Body: { catatanAdmin } (min 5 karakter)
 * - Sukses: 200 OK + permintaan detail
 * - 422 VALIDATION_ERROR | lock errors
 * - 404 PERMINTAAN_NOT_FOUND
 * - 403 FORBIDDEN
 */
export const rejectPermintaan = asyncHandler(async (req, res) => {
  const data = rejectPermintaanSchema.parse(req.body);
  const permintaan = await rejectPermintaanService(
    req.params.id,
    req.user.id,
    data,
  );

  return sendSuccess(res, {
    status: 200,
    data: permintaan,
  });
});
