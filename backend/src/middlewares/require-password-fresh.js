/**
 * src/middlewares/require-password-fresh.js
 *
 * Middleware untuk memaksa user ganti password awal sebelum bisa akses endpoint bisnis.
 *
 * Aktif kapan? Saat `req.user.mustChangePassword === true`.
 *   - Set saat admin create user baru dengan password default (Phase 3 nanti)
 *   - Set saat admin reset password user (Phase 3 nanti)
 *   - Di-reset ke false otomatis oleh service changePassword (Step 2.3.2)
 *
 * Posisi di chain route bisnis Phase 3+:
 *   authenticate                 -> set req.user
 *   requireActiveAccount         -> cek statusAkun AKTIF
 *   requirePasswordFresh         -> cek mustChangePassword=false   [INI]
 *   authorize('ADMIN', ...)      -> cek role
 *   controller
 *
 * Whitelist (TIDAK pakai middleware ini):
 *   - GET  /auth/me              -> user tetap bisa lihat profil
 *   - POST /auth/change-password -> endpoint untuk MENGATASI mustChangePassword
 *   - POST /auth/logout          -> user tetap bisa logout
 *
 * Implementasi-wise: middleware ini TIDAK di-pasang di route auth manapun.
 * Phase 3+ baru pakai di route bisnis (barang, permintaan, approval, dll).
 */

import { AppError } from '../utils/app-error.js';

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export function requirePasswordFresh(req, _res, next) {
  // Safety net: butuh req.user.mustChangePassword (boolean) dari authenticate.
  // Pakai cek tipe boolean (bukan cuma truthy) supaya bug "field undefined"
  // tidak diam-diam lolos seperti "tidak perlu ganti password".
  if (!req.user || typeof req.user.mustChangePassword !== 'boolean') {
    return next(
      new AppError(
        'AUTH_MIDDLEWARE_ORDER_ERROR',
        'requirePasswordFresh() dipanggil tanpa authenticate. Pasang authenticate sebelumnya.',
        500,
      ),
    );
  }

  // Block kalau user wajib ganti password.
  if (req.user.mustChangePassword === true) {
    return next(
      new AppError(
        'PASSWORD_CHANGE_REQUIRED',
        'Silakan ganti password sebelum melanjutkan.',
        403,
      ),
    );
  }

  // OK -- password sudah pernah diganti / tidak wajib ganti.
  next();
}
