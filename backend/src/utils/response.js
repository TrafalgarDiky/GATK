/**
 * Kirim response sukses dengan format standar.
 *
 * @param {import('express').Response} res
 * @param {{ data?: unknown, message?: string, status?: number }} [payload]
 */
export function sendSuccess(res, payload = {}) {
  const { data, message, status = 200 } = payload;

  const body = { success: true };
  if (data !== undefined) body.data = data;
  if (message !== undefined) body.message = message;

  return res.status(status).json(body);
}

/**
 * Kirim response error dengan format standar.
 *
 * @param {import('express').Response} res
 * @param {{ code: string, message: string, status?: number }} payload
 */
export function sendError(res, payload) {
  const { code, message, status = 500 } = payload;

  const body = {
    success: false,
    error: { code, message },
  };

  return res.status(status).json(body);
}
