/**
 * src/routes/stok.routes.js
 *
 * Router manajemen stok (Phase 3.3).
 * Di-mount di `/api/v1/stok` lewat routes/index.js.
 *
 * Middleware chain (semua endpoint ADMIN only):
 *   authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(ADMIN)
 */

import { Router } from 'express';

import { restockBarang, penyesuaianStok, listStokLog, getStokMasuk } from '../controllers/stok.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const stokAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

router.get('/log', ...stokAdminChain, listStokLog);
router.get('/masuk', ...stokAdminChain, getStokMasuk);
router.post('/masuk', ...stokAdminChain, restockBarang);
router.post('/penyesuaian', ...stokAdminChain, penyesuaianStok);

export default router;
