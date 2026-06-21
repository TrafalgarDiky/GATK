/**
 * src/middlewares/upload-barang-image.js
 *
 * Multer middleware upload gambar barang ke uploads/items/.
 * Dipakai di POST /api/v1/barang/:id/image (ADMIN only).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import multer from 'multer';

import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

const ALLOWED_MIMES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const multerInstance = multer({
  storage: multer.diskStorage({
    destination: async (_req, _file, cb) => {
      try {
        const dir = getBarangItemsUploadDir();
        await fs.mkdir(dir, { recursive: true });
        cb(null, dir);
      } catch (err) {
        cb(err);
      }
    },
    filename: (_req, file, cb) => {
      const ext = mimeToExtension(file.mimetype);
      cb(null, `tmp-${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`);
    },
  }),
  limits: {
    fileSize: env.UPLOAD_MAX_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(
      new AppError(
        'VALIDATION_ERROR',
        'Format file tidak valid. Hanya JPG, PNG, dan WebP yang diizinkan.',
        422,
      ),
    );
  },
});

/**
 * Absolute path ke folder uploads/items.
 *
 * @returns {string}
 */
export function getBarangItemsUploadDir() {
  return path.join(process.cwd(), env.UPLOAD_DIR, 'items');
}

/**
 * Map MIME type ke ekstensi file final.
 *
 * @param {string} mimetype
 * @returns {'jpg' | 'png' | 'webp'}
 */
export function mimeToExtension(mimetype) {
  if (mimetype === 'image/png') return 'png';
  if (mimetype === 'image/webp') return 'webp';
  return 'jpg';
}

/**
 * Multer uploader barang dengan error mapping ke AppError.
 * Pakai: uploadBarangImage.single('image')
 */
export const uploadBarangImage = {
  /**
   * @param {string} fieldName
   * @returns {import('express').RequestHandler}
   */
  single(fieldName) {
    const middleware = multerInstance.single(fieldName);
    return (req, res, next) => {
      middleware(req, res, (err) => {
        if (!err) return next();

        if (err instanceof AppError) return next(err);

        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new AppError(
              'PAYLOAD_TOO_LARGE',
              `Ukuran file melebihi batas maksimum (${env.UPLOAD_MAX_SIZE} bytes)`,
              413,
            ),
          );
        }

        return next(err);
      });
    };
  },
};
