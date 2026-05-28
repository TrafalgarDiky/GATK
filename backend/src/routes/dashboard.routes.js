/**
 * src/routes/dashboard.routes.js
 *
 * Router dashboard per role (Phase 6).
 * Di-mount di `/api/v1/dashboard` lewat routes/index.js.
 *
 * Middleware chain:
 *   ADMIN  -> authorize(ADMIN)
 *   STAFF    -> authorize(STAFF)
 *   PETUGAS  -> authorize(PETUGAS)
 */

import { Router } from 'express';

import {
  getAdminDashboard,
  getStaffDashboard,
  getPetugasDashboard,
} from '../controllers/dashboard.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const dashboardAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

const dashboardStaffChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('STAFF'),
];

const dashboardPetugasChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('PETUGAS'),
];

router.get('/admin', ...dashboardAdminChain, getAdminDashboard);
router.get('/staff', ...dashboardStaffChain, getStaffDashboard);
router.get('/petugas', ...dashboardPetugasChain, getPetugasDashboard);

export default router;
