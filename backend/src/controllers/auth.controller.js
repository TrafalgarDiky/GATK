/**
 * src/controllers/auth.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/auth/*.
 * Controller ini SENGAJA TIPIS -- tugasnya cuma:
 *   1. Parse & validate body pakai Zod schema -> data bersih.
 *   2. Panggil service untuk eksekusi business logic.
 *   3. Format response pakai sendSuccess.
 *
 * Tidak ada business logic, tidak ada try/catch.
 * Semua error (ZodError, AppError, Prisma error) auto-forward via asyncHandler
 * -> errorHandler -> response konsisten.
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  refreshSchema,
} from '../validators/auth.schema.js';
// Rename `login` & `changePassword` dari service supaya tidak konflik dengan export di file ini.
import {
  registerStaff,
  login as loginService,
  changePassword as changePasswordService,
  refreshAccessToken as refreshAccessTokenService,
  logout as logoutService,
} from '../services/auth.service.js';

/**
 * POST /api/v1/auth/register
 *
 * Body: { nama, email, password, divisi }
 * - Sukses: 201 Created + user safe (tanpa passwordHash)
 * - 422 VALIDATION_ERROR: input gagal Zod
 * - 409 DUPLICATE_ENTRY  : email sudah terdaftar (Prisma P2002)
 */
export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const user = await registerStaff(data);

  return sendSuccess(res, {
    status: 201,
    message: 'Registrasi berhasil. Akun menunggu verifikasi admin.',
    data: user,
  });
});

/**
 * POST /api/v1/auth/login
 *
 * Body: { email, password }
 * - Sukses: 200 OK + { user, tokens: { accessToken, refreshToken } }
 * - 422 VALIDATION_ERROR : input gagal Zod
 * - 401 INVALID_CREDENTIALS: email tidak ada / password salah (pesan sama)
 * - 403 ACCOUNT_NOT_ACTIVE : status BELUM_VERIFIKASI
 * - 403 ACCOUNT_REJECTED   : status DITOLAK
 */
export const login = asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);
  const result = await loginService(data);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * POST /api/v1/auth/refresh
 *
 * Body: { refreshToken }
 * - Sukses: 200 OK + { accessToken } (tanpa rotation refresh token)
 * - 422 VALIDATION_ERROR : body kosong / refreshToken missing
 * - 401 INVALID_TOKEN / TOKEN_EXPIRED / USER_NOT_FOUND : dari verify refresh atau user dihapus
 * - 403 ACCOUNT_NOT_ACTIVE / ACCOUNT_REJECTED : status non-AKTIF (mirror login)
 *
 * Endpoint publik -- tidak butuh access token.
 * mustChangePassword=true tetap boleh refresh (user perlu access untuk whitelist auth).
 */
export const refresh = asyncHandler(async (req, res) => {
  const data = refreshSchema.parse(req.body);
  const result = await refreshAccessTokenService(data.refreshToken);

  return sendSuccess(res, {
    status: 200,
    data: result,
  });
});

/**
 * GET /api/v1/auth/me
 *
 * Return profile user yang sedang login.
 * Middleware chain: authenticate (cuma). Tanpa requireActiveAccount supaya user
 * dengan status BELUM_VERIFIKASI / DITOLAK / mustChangePassword=true tetap
 * bisa lihat profilnya sendiri (UX baik -- tahu kenapa akunnya bermasalah).
 *
 * - Sukses: 200 OK + user safe (sama struktur dengan response register/login.user)
 * - 401 MISSING_TOKEN / INVALID_TOKEN / TOKEN_EXPIRED / USER_NOT_FOUND : dari authenticate
 */
export const getMe = asyncHandler(async (req, res) => {
  // req.user sudah whitelisted di middleware authenticate -- aman dipakai langsung.
  return sendSuccess(res, {
    status: 200,
    data: req.user,
  });
});

/**
 * POST /api/v1/auth/change-password
 *
 * Body: { currentPassword, newPassword }
 * Middleware chain: authenticate + requireActiveAccount
 *
 * Setelah sukses, TIDAK return token baru. User harus login ulang manual
 * (simple version KKP -- tidak ada auto-token-rotation).
 *
 * - Sukses: 200 OK + message konfirmasi
 * - 422 VALIDATION_ERROR     : newPassword gagal Zod
 * - 401 INVALID_CREDENTIALS  : currentPassword salah
 * - 422 PASSWORD_SAME_AS_OLD : newPassword sama dengan currentPassword
 * - 401 (dari authenticate)
 * - 403 ACCOUNT_NOT_ACTIVE / ACCOUNT_REJECTED (dari requireActiveAccount)
 */
export const changePassword = asyncHandler(async (req, res) => {
  const data = changePasswordSchema.parse(req.body);
  await changePasswordService(req.user.id, data);

  return sendSuccess(res, {
    status: 200,
    message: 'Password berhasil diubah. Silakan login ulang.',
  });
});

/**
 * POST /api/v1/auth/logout
 *
 * Middleware chain: authenticate only (whitelist mustChangePassword).
 * Stateless: server tidak revoke token -- client hapus access + refresh setelah 200.
 *
 * - Sukses: 200 OK + message konfirmasi
 * - 401 MISSING_TOKEN / INVALID_TOKEN / TOKEN_EXPIRED / USER_NOT_FOUND : dari authenticate
 */
export const logout = asyncHandler(async (_req, res) => {
  await logoutService();

  return sendSuccess(res, {
    status: 200,
    message: 'Logout berhasil.',
  });
});
