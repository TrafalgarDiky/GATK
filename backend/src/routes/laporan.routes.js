/**
 * src/routes/laporan.routes.js
 *
 * Router laporan agregat (Phase 6).
 * Di-mount di `/api/v1/laporan` lewat routes/index.js.
 *
 * Middleware chain (semua endpoint ADMIN only):
 *   authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(ADMIN)
 */

import { Router } from 'express';

import {
  getLaporanPengeluaran,
  getLaporanStok,
  getLaporanStokMutasi,
} from '../controllers/laporan.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const laporanAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

router.get('/stok/mutasi', ...laporanAdminChain, getLaporanStokMutasi);
router.get('/stok', ...laporanAdminChain, getLaporanStok);
router.get('/pengeluaran', ...laporanAdminChain, getLaporanPengeluaran);

export default router;
