/**
 * src/controllers/user.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/users/* (Phase 3.2).
 * Controller tipis: parse input -> service -> sendSuccess.
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import { listUsersSchema, createUserSchema, updateUserSchema } from '../validators/user.schema.js';
import {
  listUsers as listUsersService,
  getUserById as getUserByIdService,
  verifyUser as verifyUserService,
  rejectUser as rejectUserService,
  deactivateUser as deactivateUserService,
  createUser as createUserService,
  updateUser as updateUserService,
  deleteUser as deleteUserService,
  resetUserPassword as resetUserPasswordService,
} from '../services/user.service.js';

/**
 * GET /api/v1/users
 *
 * Query: page, limit, search, role, statusAkun
 * - Sukses: 200 OK + { items: [...], meta: { page, limit, total, totalPages } }
 * - 422 VALIDATION_ERROR : query invalid
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const listUsers = asyncHandler(async (req, res) => {
  const query = listUsersSchema.parse(req.query);
  const result = await listUsersService(query);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * POST /api/v1/users
 *
 * Body: nama, email, divisi, role (STAFF | PETUGAS)
 * - Sukses: 201 Created + { user, tempPassword }
 * - 422 VALIDATION_ERROR : body invalid / role ADMIN
 * - 409 DUPLICATE_ENTRY  : email sudah terdaftar
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const createUser = asyncHandler(async (req, res) => {
  const data = createUserSchema.parse(req.body);
  const result = await createUserService(data);

  return sendSuccess(res, {
    status: 201,
    data: result,
    message: 'User berhasil dibuat.',
  });
});

/**
 * PATCH /api/v1/users/:id
 *
 * Body (partial): nama?, divisi?, role?
 * - Sukses: 200 OK + user safe
 * - 422 VALIDATION_ERROR     : body kosong / invalid
 * - 422 CANNOT_CHANGE_OWN_ROLE : admin ubah role sendiri
 * - 404 USER_NOT_FOUND         : id tidak ada
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const updateUser = asyncHandler(async (req, res) => {
  const data = updateUserSchema.parse(req.body);
  const user = await updateUserService(req.params.id, data, req.user.id);

  return sendSuccess(res, {
    status: 200,
    data: user,
    message: 'User berhasil diperbarui.',
  });
});

/**
 * GET /api/v1/users/:id
 *
 * - Sukses: 200 OK + user safe (tanpa passwordHash)
 * - 404 USER_NOT_FOUND : id tidak ada
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const getUserById = asyncHandler(async (req, res) => {
  const user = await getUserByIdService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    data: user,
  });
});

/**
 * POST /api/v1/users/:id/verify
 *
 * - Sukses: 200 OK + user safe (statusAkun AKTIF)
 * - 404 USER_NOT_FOUND : id tidak ada
 * - 422 INVALID_STATUS_TRANSITION : bukan STAFF atau bukan BELUM_VERIFIKASI
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const verifyUser = asyncHandler(async (req, res) => {
  const user = await verifyUserService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    data: user,
    message: 'User berhasil diverifikasi.',
  });
});

/**
 * POST /api/v1/users/:id/reject
 *
 * - Sukses: 200 OK + user safe (statusAkun DITOLAK)
 * - 404 USER_NOT_FOUND : id tidak ada
 * - 422 INVALID_STATUS_TRANSITION : bukan BELUM_VERIFIKASI
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const rejectUser = asyncHandler(async (req, res) => {
  const user = await rejectUserService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    data: user,
    message: 'User berhasil ditolak.',
  });
});

/**
 * POST /api/v1/users/:id/deactivate
 *
 * - Sukses: 200 OK + user safe (statusAkun DITOLAK)
 * - 404 USER_NOT_FOUND : id tidak ada
 * - 422 INVALID_STATUS_TRANSITION : bukan AKTIF
 */
export const deactivateUser = asyncHandler(async (req, res) => {
  const user = await deactivateUserService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    data: user,
    message: 'User berhasil dinonaktifkan.',
  });
});

/**
 * DELETE /api/v1/users/:id
 *
 * - Sukses: 200 OK + message
 * - 404 USER_NOT_FOUND       : id tidak ada
 * - 422 CANNOT_DELETE_SELF   : admin hapus akun sendiri
 * - 409 LAST_ADMIN           : admin terakhir di sistem
 * - 409 USER_IN_USE          : masih direferensi
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const deleteUser = asyncHandler(async (req, res) => {
  await deleteUserService(req.params.id, req.user.id);

  return sendSuccess(res, {
    status: 200,
    message: 'User berhasil dihapus.',
  });
});

/**
 * POST /api/v1/users/:id/reset-password
 *
 * Body kosong — admin tidak kirim password custom.
 * - Sukses: 200 OK + { user, tempPassword }
 * - 404 USER_NOT_FOUND : id tidak ada
 * - 401 / 403 : middleware chain (ADMIN only)
 */
export const resetUserPassword = asyncHandler(async (req, res) => {
  const result = await resetUserPasswordService(req.params.id);

  return sendSuccess(res, {
    status: 200,
    data: result,
    message: 'Password user berhasil direset.',
  });
});
