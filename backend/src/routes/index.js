import { Router } from 'express';

import { env } from '../config/env.js';
import authRoutes from './auth.routes.js';
import barangRoutes from './barang.routes.js';
import stokRoutes from './stok.routes.js';
import userRoutes from './user.routes.js';
import permintaanRoutes from './permintaan.routes.js';
import tugasRoutes from './tugas.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import laporanRoutes from './laporan.routes.js';
import notifikasiRoutes from './notifikasi.routes.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

/**
 * Health check endpoint.
 *
 * GET /api/v1/health
 */
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'GATK API is running',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Domain routers.
 * Tiap domain (auth, barang, permintaan, dll) di-pisah file untuk skalabilitas.
 */
router.use('/auth', authRoutes);
router.use('/barang', barangRoutes);
router.use('/stok', stokRoutes);
router.use('/users', userRoutes);
router.use('/permintaan', permintaanRoutes);
router.use('/tugas', tugasRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/laporan', laporanRoutes);
router.use('/notifikasi', notifikasiRoutes);

/**
 * DEV/TEST ONLY -- endpoint dummy untuk manual test chain middleware Step 2.3.4.
 * Chain: authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize.
 * Tidak di-mount di production (NODE_ENV=production).
 *
 * GET /api/v1/dev/protected-demo
 */
if (env.NODE_ENV !== 'production') {
  router.get(
    '/dev/protected-demo',
    authenticate,
    requireActiveAccount,
    requirePasswordFresh,
    authorize('STAFF', 'ADMIN', 'PETUGAS'),
    (_req, res) =>
      sendSuccess(res, {
        message: 'Protected demo OK (dev/test only)',
        data: { ok: true },
      }),
  );
}

export default router;
