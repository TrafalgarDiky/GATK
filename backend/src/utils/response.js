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
 * Field `details` opsional, dipakai untuk list error per-field (mis. dari ZodError).
 * Kalau tidak diisi, field-nya tidak muncul di response (backward compat).
 *
 * @param {import('express').Response} res
 * @param {{
 *   code: string,
 *   message: string,
 *   status?: number,
 *   details?: Array<{ path: string, message: string }>,
 * }} payload
 */
export function sendError(res, payload) {
  const { code, message, status = 500, details } = payload;

  const body = {
    success: false,
    error: { code, message },
  };
  if (details !== undefined) body.error.details = details;

  return res.status(status).json(body);
}
