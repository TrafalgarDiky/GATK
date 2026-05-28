/**
 * src/middlewares/require-active-account.js
 *
 * Middleware untuk memastikan akun user dalam status AKTIF.
 * Pasang SETELAH authenticate (butuh req.user), SEBELUM authorize.
 *
 * Urutan route chain:
 *   authenticate            -> set req.user
 *   requireActiveAccount    -> blok BELUM_VERIFIKASI / DITOLAK
 *   [mustChangePassword]    -> future middleware terpisah
 *   authorize('ADMIN')      -> cek role
 *   controller
 *
 * Kapan middleware ini trigger?
 *   Login sudah blok non-AKTIF, jadi middleware ini terutama nangkap kasus
 *   "status berubah setelah token diterbitkan":
 *     - user login pas AKTIF -> token valid 1 hari
 *     - admin reject akun di tengah jalan -> status -> DITOLAK
 *     - user pakai token lama -> middleware ini blok dengan kode spesifik
 */

import { AppError } from '../utils/app-error.js';

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export function requireActiveAccount(req, _res, next) {
  // Safety net: pastikan authenticate sudah jalan sebelumnya.
  if (!req.user || typeof req.user.statusAkun !== 'string') {
    return next(
      new AppError(
        'AUTH_MIDDLEWARE_ORDER_ERROR',
        'requireActiveAccount() dipanggil tanpa authenticate. Pasang authenticate sebelumnya.',
        500,
      ),
    );
  }

  // Switch eksplisit per status -- pesan & code disesuaikan ke kebutuhan UX frontend.
  switch (req.user.statusAkun) {
    case 'AKTIF':
      // Happy path -- lanjut ke middleware berikut.
      return next();

    case 'BELUM_VERIFIKASI':
      return next(
        new AppError(
          'ACCOUNT_NOT_ACTIVE',
          'Akun belum diverifikasi admin',
          403,
        ),
      );

    case 'DITOLAK':
      return next(
        new AppError('ACCOUNT_REJECTED', 'Akun ditolak admin', 403),
      );

    default:
      // Fallback defensif -- kalau enum di schema bertambah dan middleware
      // belum di-update, jangan diam-diam loloskan request.
      return next(
        new AppError(
          'ACCOUNT_NOT_ACTIVE',
          `Status akun tidak diizinkan: ${req.user.statusAkun}`,
          403,
        ),
      );
  }
}
