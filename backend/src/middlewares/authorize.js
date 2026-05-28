/**
 * src/middlewares/authorize.js
 *
 * RBAC middleware -- jawab pertanyaan: "boleh akses endpoint ini?"
 *
 * Pattern: factory function.
 *   authorize('ADMIN', 'PETUGAS')
 *      ^^^^^^^^^^^^^^^^^^^^^^^^^   <- dipanggil SEKALI saat boot, validasi role list
 *      |
 *      v
 *   return middleware (req, res, next) -> dipanggil Express tiap request
 *
 * WAJIB dipasang SETELAH authenticate, karena butuh req.user.
 * Kalau dilupa -> 500 AUTH_MIDDLEWARE_ORDER_ERROR (signal dev bug, bukan auth issue).
 *
 * Pemakaian:
 *   router.post('/approve/:id',
 *     authenticate,
 *     requireActiveAccount,
 *     authorize('ADMIN'),
 *     approveRequest);
 *
 *   router.get('/tugas',
 *     authenticate,
 *     requireActiveAccount,
 *     authorize('PETUGAS', 'ADMIN'),
 *     getTugas);
 */

import { AppError } from '../utils/app-error.js';

/**
 * Daftar role yang valid di sistem (sumber truth: schema.prisma enum Role).
 * Dipakai untuk validasi argumen factory di boot time -- cegah typo
 * seperti `authorize('ADMINN')` yang baru ketauan saat request masuk.
 */
const VALID_ROLES = ['STAFF', 'ADMIN', 'PETUGAS'];

/**
 * Factory middleware RBAC.
 *
 * @param {...('STAFF'|'ADMIN'|'PETUGAS')} allowedRoles - Role yang boleh akses.
 *        Minimal 1 role. Multi-role pakai OR logic (cukup match salah satu).
 * @returns {(req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => void}
 * @throws {TypeError} kalau dipanggil tanpa argumen atau role tidak dikenal (boot-time check).
 *
 * @example
 *   authorize('ADMIN')             // hanya ADMIN
 *   authorize('ADMIN', 'PETUGAS')  // ADMIN ATAU PETUGAS
 */
export function authorize(...allowedRoles) {
  // -------------------------------------------------------------
  // Boot-time validation -- fail fast saat server start, bukan saat request masuk.
  // -------------------------------------------------------------
  if (allowedRoles.length === 0) {
    throw new TypeError('authorize() butuh minimal 1 role. Contoh: authorize("ADMIN")');
  }

  for (const role of allowedRoles) {
    if (!VALID_ROLES.includes(role)) {
      throw new TypeError(
        `authorize(): role '${role}' tidak dikenal. Valid: ${VALID_ROLES.join(', ')}`,
      );
    }
  }

  // -------------------------------------------------------------
  // Return middleware -- dipanggil Express per request.
  // -------------------------------------------------------------
  return function authorizeMiddleware(req, _res, next) {
    // [1] req.user wajib sudah di-set oleh authenticate.
    //     Kalau tidak ada -> dev lupa pasang authenticate. Lempar 500 dengan
    //     code khusus supaya dev tahu pasti bedanya dgn auth failure beneran.
    if (!req.user || typeof req.user.role !== 'string') {
      return next(
        new AppError(
          'AUTH_MIDDLEWARE_ORDER_ERROR',
          'authorize() dipanggil tanpa authenticate. Pasang authenticate sebelum authorize().',
          500,
        ),
      );
    }

    // [2] Role check (OR logic -- cukup match salah satu allowedRole).
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'FORBIDDEN',
          `Akses ditolak. Endpoint ini hanya untuk role: ${allowedRoles.join(', ')}`,
          403,
        ),
      );
    }

    // [3] OK -- lanjut ke middleware berikutnya / controller.
    next();
  };
}
