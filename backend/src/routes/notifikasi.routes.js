/**
 * src/routes/notifikasi.routes.js
 *
 * Rute manajemen FCM device token.
 * Semua endpoint butuh autentikasi + akun aktif.
 */

import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { authorize } from '../middlewares/authorize.js';
import {
  registerDeviceToken,
  unregisterDeviceToken,
} from '../controllers/notifikasi.controller.js';

const router = Router();

// Semua route butuh login + akun aktif + role PETUGAS
router.use(authenticate, requireActiveAccount, authorize('PETUGAS'));

/**
 * POST /api/v1/notifikasi/device-token
 * Daftarkan FCM token device ke server.
 */
router.post('/device-token', registerDeviceToken);

/**
 * DELETE /api/v1/notifikasi/device-token
 * Hapus semua token milik user ini (dipanggil saat logout).
 */
router.delete('/device-token', unregisterDeviceToken);

export default router;
