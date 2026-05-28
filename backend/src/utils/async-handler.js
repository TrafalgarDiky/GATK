/**
 * src/utils/async-handler.js
 *
 * Higher-order function untuk wrap controller async di Express.
 * Auto-forward error dari Promise yang reject -> ke `next(err)` -> error handler.
 *
 * KENAPA file ini ada padahal Express 5 sudah handle native?
 *   Express 5 (>= Sept 2024) memang sudah auto-catch rejected Promise dari handler,
 *   jadi `asyncHandler` SECARA TEKNIS opsional di stack kita (express@^5.2.1).
 *
 *   Tetap kita pakai karena:
 *     1. Eksplisit > implisit -- saat baca code langsung kelihatan async-safe.
 *     2. Portable kalau suatu saat ganti framework / downgrade.
 *     3. Tempat hook nantinya: logging, metrics, request timing.
 *     4. Konsisten dengan 90% tutorial / boilerplate Express di luar sana.
 *
 * Dipakai oleh: semua controller (Phase 2 - Phase 7).
 *
 * Cara pakai:
 *   import { asyncHandler } from '../utils/async-handler.js';
 *
 *   router.get('/users/:id', asyncHandler(async (req, res) => {
 *     const user = await userService.findById(req.params.id);
 *     if (!user) throw new AppError('NOT_FOUND', 'User tidak ada', 404);
 *     res.json(user);
 *   }));
 */

/**
 * Wrap controller async supaya error dari Promise reject otomatis di-forward
 * ke Express error handler tanpa harus try/catch di setiap controller.
 *
 * @param {(req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => Promise<unknown>} fn
 *        Controller / middleware async yang mau di-wrap.
 * @returns {(req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => void}
 *          Handler baru yang aman dipasang ke Express router.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  // Promise.resolve(...) defensive: kalau fn TIDAK return Promise (mis. function biasa
  // yang lupa di-mark async), tetap dibungkus jadi Promise -> .catch tetap jalan.
  Promise.resolve(fn(req, res, next)).catch(next);
};
