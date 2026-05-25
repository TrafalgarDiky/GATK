import { sendError } from '../utils/response.js';

/**
 * Global error handler.
 * Harus dipasang PALING TERAKHIR setelah semua route.
 * Express mengenalinya sebagai error handler karena memiliki 4 parameter (err, req, res, next).
 *
 * @param {unknown} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
export function errorHandler(err, _req, res, _next) {
  const status = typeof err?.status === 'number' ? err.status : 500;
  const code = typeof err?.code === 'string' ? err.code : 'INTERNAL_SERVER_ERROR';
  const message =
    typeof err?.message === 'string' && err.message.length > 0
      ? err.message
      : 'Something went wrong';

  console.error('[ErrorHandler]', err);

  sendError(res, { code, message, status });
}
