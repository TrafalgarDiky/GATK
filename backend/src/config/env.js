import { z } from 'zod';

/**
 * Schema validasi environment variables.
 * Zod akan cek semua variable saat server start.
 * Kalau ada yang salah/kosong → server GAGAL start dengan pesan jelas.
 */
const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi'),

  // JWT (opsional di Step 1.1, wajib di Phase 2)
  JWT_ACCESS_SECRET: z.string().min(1).default('dev_access_secret_change_me'),
  JWT_REFRESH_SECRET: z.string().min(1).default('dev_refresh_secret_change_me'),
  JWT_ACCESS_EXPIRES: z.string().default('1d'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),

  // Upload
  UPLOAD_MAX_SIZE: z.coerce.number().int().positive().default(5242880),
  UPLOAD_DIR: z.string().default('uploads'),

  // Firebase Cloud Messaging (opsional — push notification)
  // Isi dengan JSON string dari Firebase Console → Project Settings → Service Accounts
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
});

/**
 * Parse dan validasi semua environment variables.
 * Panggil ini sekali saat server start.
 */
function validateEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('[Config] Environment variables tidak valid:');
    result.error.issues.forEach((issue) => {
      console.error(`  ✗ ${issue.path.join('.')}: ${issue.message}`);
    });
    process.exit(1);
  }

  return result.data;
}

export const env = validateEnv();
