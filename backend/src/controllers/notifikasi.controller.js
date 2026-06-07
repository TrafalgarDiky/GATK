/**
 * src/controllers/notifikasi.controller.js
 *
 * Endpoint manajemen device token FCM untuk PETUGAS mobile.
 */

import prisma from '../config/prisma.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * POST /api/v1/notifikasi/device-token
 *
 * Daftar / perbarui FCM token perangkat.
 * Body: { token: string, platform: "android" | "ios" }
 */
export async function registerDeviceToken(req, res) {
  const { token, platform } = req.body;

  if (!token || typeof token !== 'string' || token.trim() === '') {
    return sendError(res, 'VALIDATION_ERROR', 'token wajib diisi', 422);
  }
  if (!['android', 'ios'].includes(platform)) {
    return sendError(res, 'VALIDATION_ERROR', 'platform harus "android" atau "ios"', 422);
  }

  const userId = req.user.id;

  // Upsert: kalau token sudah ada (milik user lain), overwrite userId-nya.
  // Kalau belum ada, buat baru.
  await prisma.deviceToken.upsert({
    where: { token },
    update: { userId, platform, updatedAt: new Date() },
    create: { userId, token, platform },
  });

  return sendSuccess(res, { message: 'Device token berhasil didaftarkan' }, 200);
}

/**
 * DELETE /api/v1/notifikasi/device-token
 *
 * Hapus semua device token milik user yang sedang login.
 * Dipanggil saat logout agar tidak ada notifikasi ke device lama.
 */
export async function unregisterDeviceToken(req, res) {
  await prisma.deviceToken.deleteMany({
    where: { userId: req.user.id },
  });

  return sendSuccess(res, { message: 'Device token berhasil dihapus' }, 200);
}
