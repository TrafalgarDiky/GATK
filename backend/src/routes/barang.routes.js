/**
 * src/routes/barang.routes.js
 *
 * Router master barang ATK (Phase 3.1).
 * Di-mount di `/api/v1/barang` lewat routes/index.js.
 *
 * Middleware chain:
 *   read  -> authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(STAFF, ADMIN, PETUGAS)
 *   write -> authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(ADMIN)
 */

import { Router } from 'express';

import {
  listBarang,
  getBarangById,
  getLowStockBarang,
  createBarang,
  updateBarang,
  deleteBarang,
  uploadBarangImage as uploadBarangImageHandler,
} from '../controllers/barang.controller.js';
import { uploadBarangImage } from '../middlewares/upload-barang-image.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const barangReadChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('STAFF', 'ADMIN', 'PETUGAS'),
];

const barangAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

router.get('/', ...barangReadChain, listBarang);
router.get('/low-stock', ...barangAdminChain, getLowStockBarang);
router.post('/', ...barangAdminChain, createBarang);
router.post(
  '/:id/image',
  ...barangAdminChain,
  uploadBarangImage.single('image'),
  uploadBarangImageHandler,
);
router.get('/:id', ...barangReadChain, getBarangById);
router.patch('/:id', ...barangAdminChain, updateBarang);
router.delete('/:id', ...barangAdminChain, deleteBarang);

export default router;
