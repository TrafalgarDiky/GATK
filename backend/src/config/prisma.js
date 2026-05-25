import { PrismaClient } from '@prisma/client';

/**
 * Singleton Prisma Client.
 *
 * Menggunakan satu instance yang sama di seluruh aplikasi
 * untuk menghindari koneksi DB yang menumpuk.
 */
const prisma = new PrismaClient();

export default prisma;
