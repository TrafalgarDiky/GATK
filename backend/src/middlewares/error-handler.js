/**
 * src/middlewares/error-handler.js
 *
 * Global error handler. Harus dipasang PALING TERAKHIR setelah semua route.
 * Express mengenalinya sebagai error handler karena punya 4 parameter
 * (err, req, res, next).
 *
 * Tugas:
 *   1. Recognize tipe error yang umum (AppError, Zod, JWT, Prisma).
 *   2. Map ke HTTP status + response code yang konsisten.
 *   3. Log error untuk debug (server-side).
 *   4. Jangan leak detail internal ke client di production.
 *
 * Urutan deteksi PENTING -- dari spesifik ke generic.
 * Begitu match, return -- jangan jatuh ke cek berikutnya.
 */

import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

import { AppError } from '../utils/app-error.js';
import { sendError } from '../utils/response.js';
import { env } from '../config/env.js';

/**
 * Global error handler.
 *
 * @param {unknown} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
export function errorHandler(err, _req, res, _next) {
  // -------------------------------------------------------------
  // 1. AppError -- error yang kita throw sendiri, info sudah lengkap.
  // -------------------------------------------------------------
  if (err instanceof AppError) {
    return sendError(res, {
      code: err.code,
      message: err.message,
      status: err.status,
    });
  }

  // -------------------------------------------------------------
  // 2. ZodError -- validasi input gagal (422 Unprocessable Entity).
  //    err.issues = array { path: [...], message: '...', code: '...' }
  // -------------------------------------------------------------
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return sendError(res, {
      code: 'VALIDATION_ERROR',
      message: 'Input tidak valid',
      status: 422,
      details,
    });
  }

  // -------------------------------------------------------------
  // 3. JWT errors (401 Unauthorized).
  //    PENTING: cek TokenExpiredError DULU karena extends JsonWebTokenError.
  // -------------------------------------------------------------
  if (err instanceof jwt.TokenExpiredError) {
    return sendError(res, {
      code: 'TOKEN_EXPIRED',
      message: 'Token sudah expired, silakan login ulang',
      status: 401,
    });
  }
  if (err instanceof jwt.JsonWebTokenError) {
    return sendError(res, {
      code: 'INVALID_TOKEN',
      message: 'Token tidak valid',
      status: 401,
    });
  }

  // -------------------------------------------------------------
  // 4. Prisma known DB errors -- mapping P-code ke HTTP status.
  // -------------------------------------------------------------
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return handlePrismaError(err, res);
  }

  // -------------------------------------------------------------
  // 5. Fallback 500 -- unknown / programmer error.
  //    Log full di server, sembunyikan detail dari client di production.
  // -------------------------------------------------------------
  console.error('[ErrorHandler] Unhandled error:', err);

  return sendError(res, {
    code: 'INTERNAL_SERVER_ERROR',
    message:
      env.NODE_ENV === 'production'
        ? 'Terjadi kesalahan internal'
        : (err?.message ?? 'Unknown error'),
    status: 500,
  });
}

/**
 * Handle Prisma known request errors (PrismaClientKnownRequestError).
 * Daftar code lengkap: https://www.prisma.io/docs/orm/reference/error-reference
 *
 * Yang kita map = paling sering kejadian di REST API CRUD.
 * Sisanya jatuh ke DATABASE_ERROR generic.
 *
 * @param {import('@prisma/client').Prisma.PrismaClientKnownRequestError} err
 * @param {import('express').Response} res
 */
function handlePrismaError(err, res) {
  switch (err.code) {
    case 'P2002': {
      // Unique constraint violation.
      // err.meta?.target = array nama kolom yang violation (mis. ['email']).
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : (err.meta?.target ?? 'field tertentu');
      return sendError(res, {
        code: 'DUPLICATE_ENTRY',
        message: `Data dengan ${target} sudah ada`,
        status: 409,
      });
    }

    case 'P2025':
      // Record yang dicari (update/delete) tidak ada.
      return sendError(res, {
        code: 'NOT_FOUND',
        message: 'Data tidak ditemukan',
        status: 404,
      });

    case 'P2003':
      // Foreign key constraint failed (referensi ke ID yang tidak ada).
      return sendError(res, {
        code: 'INVALID_REFERENCE',
        message: 'Referensi data tidak valid',
        status: 400,
      });

    default:
      // Prisma error lain (P1xxx koneksi, P2xxx lain, dll). Log + 500 generic.
      console.error('[ErrorHandler] Unhandled Prisma error:', err.code, err.message);
      return sendError(res, {
        code: 'DATABASE_ERROR',
        message: 'Terjadi kesalahan database',
        status: 500,
      });
  }
}
