/**
 * src/utils/app-error.js
 *
 * Custom error class untuk semua error OPERASIONAL di GATK.
 * "Operasional" = error yang sudah kita prediksi dan handle:
 *   input salah, data tidak ada, unauthorized, forbidden, conflict, dll.
 *
 * Bedakan dengan PROGRAMMER ERROR (typo, null reference, bug logic) yang
 * tidak boleh pakai AppError -- biarkan error handler balikin 500 generic.
 *
 * Dipakai oleh:
 *   - Service layer & controller (Phase 2 sampai Phase 7)
 *   - middlewares/error-handler.js (recognize via `instanceof AppError`)
 *
 * Cara pakai:
 *   throw new AppError('NOT_FOUND', 'User tidak ditemukan', 404);
 *   throw new AppError('INVALID_CREDENTIALS', 'Email atau password salah', 401);
 *   throw new AppError('FORBIDDEN', 'Hanya admin yang boleh akses', 403);
 */

/**
 * Custom application error.
 * Extends native Error supaya `instanceof Error` & `instanceof AppError` keduanya true.
 */
export class AppError extends Error {
  /**
   * @param {string} code    - Kode error stabil UPPER_SNAKE_CASE (mis. 'NOT_FOUND').
   *                           Frontend pakai ini untuk i18n / switch-case.
   *                           JANGAN ubah kode yang sudah dipakai client.
   * @param {string} message - Pesan human-readable. Boleh bahasa Indonesia.
   *                           Boleh berubah kapan saja tanpa breaking client.
   * @param {number} [status=500] - HTTP status code (400, 401, 403, 404, 409, 500, dll).
   */
  constructor(code, message, status = 500) {
    super(message);

    this.name = 'AppError';
    this.code = code;
    this.status = status;

    // Tag: ini error yang sudah kita expect (bukan bug).
    // Error handler bisa pakai ini untuk pisahkan log level (info vs critical).
    this.isOperational = true;

    // Bersihkan stack trace: drop frame constructor AppError sendiri.
    // `?.` karena method ini V8-only (Node.js punya, browser engine lain belum tentu).
    Error.captureStackTrace?.(this, AppError);
  }
}
