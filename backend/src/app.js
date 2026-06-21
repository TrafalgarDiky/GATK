import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import apiRouter from './routes/index.js';
import { errorHandler } from './middlewares/error-handler.js';
import { notFoundHandler } from './middlewares/not-found.js';

/**
 * Buat dan konfigurasi instance Express.
 *
 * Urutan middleware PENTING (Express jalan top-down):
 *   1. helmet       — pasang security headers
 *   2. cors         — izinkan cross-origin request
 *   3. body parser  — parse JSON & form body
 *   4. routes       — semua endpoint /api/v1
 *   5. notFound     — tangkap URL yang tidak cocok (404)
 *   6. errorHandler — tangkap error dari manapun (harus TERAKHIR)
 *
 * @returns {import('express').Express}
 */
export function createApp() {
  const app = express();

  // Security headers otomatis (14+ header: X-Frame-Options, dll)
  app.use(helmet());

  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:4173',
    'https://gatk.my.id',
    process.env.FRONTEND_URL,
  ].filter(Boolean);

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || /\.gatk-frontend\.pages\.dev$/.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    maxAge: 86400,
  }));

  // Parse request body JSON dan form, max 5mb
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Serve uploaded files (gambar barang).
  // Cross-Origin-Resource-Policy diset cross-origin agar frontend (port 5173)
  // bisa memuat gambar dari backend (port 3000) — Helmet default-nya same-origin.
  app.use('/uploads', (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  }, express.static(path.join(process.cwd(), 'uploads')));

  // Semua endpoint di bawah /api/v1
  app.use('/api/v1', apiRouter);

  // 404 handler — harus setelah semua route
  app.use(notFoundHandler);

  // Error handler — harus paling terakhir
  app.use(errorHandler);

  return app;
}
