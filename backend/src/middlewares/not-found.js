import { sendError } from '../utils/response.js';

/**
 * 404 handler — dipanggil saat tidak ada route yang cocok.
 * Harus dipasang SETELAH semua route, tapi SEBELUM error handler.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export function notFoundHandler(req, res) {
  sendError(res, {
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found`,
    status: 404,
  });
}
