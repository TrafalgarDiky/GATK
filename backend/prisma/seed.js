/**
 * prisma/seed.js
 *
 * Seed initial data untuk GATK:
 *   - 3 user (1 per role: ADMIN, STAFF, PETUGAS) -- status AKTIF
 *   - 5 sample barang ATK
 *
 * Cara run:
 *   npx prisma db seed         (lewat konfig "prisma.seed" di package.json)
 *   ATAU
 *   npm run db:seed            (lewat script package.json)
 *
 * Sifat:
 *   - IDEMPOTENT: pakai `upsert` based on unique key (email / kodeBarang).
 *     Re-run berkali-kali aman, hasil akhir selalu sama.
 *   - Full refresh: update semua field saat user/barang sudah ada,
 *     supaya seed state selalu predictable.
 *
 * Password seeded users (DEV ONLY -- WAJIB ganti sebelum deploy):
 *   admin@gatk.dev    -> Admin123!
 *   staff@gatk.dev    -> Staff123!
 *   petugas@gatk.dev  -> Petugas123!
 */

import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password.js';

const prisma = new PrismaClient();

// =============================================================
// Seed Data Definitions
// =============================================================

/**
 * 3 user demo (1 per role).
 * `plainPassword` di-hash via bcrypt sebelum insert (TIDAK pernah disimpan plain).
 */
const USERS_SEED = [
  {
    nama: 'Admin GATK',
    email: 'admin@gatk.dev',
    divisi: 'IT',
    role: 'ADMIN',
    plainPassword: 'Admin123!',
  },
  {
    nama: 'Staff Demo',
    email: 'staff@gatk.dev',
    divisi: 'HR',
    role: 'STAFF',
    plainPassword: 'Staff123!',
  },
  {
    nama: 'Petugas Demo',
    email: 'petugas@gatk.dev',
    divisi: 'GA',
    role: 'PETUGAS',
    plainPassword: 'Petugas123!',
  },
];

/**
 * 5 sample barang ATK.
 * stokMinimum dipakai untuk low-stock warning (cek <= stokMinimum di dashboard).
 */
const BARANG_SEED = [
  { kodeBarang: 'ATK-001', namaBarang: 'Pulpen Standard',   kategori: 'Alat Tulis', satuan: 'pcs', stok: 100, stokMinimum: 20 },
  { kodeBarang: 'ATK-002', namaBarang: 'Kertas A4 80gsm',   kategori: 'Kertas',     satuan: 'rim', stok: 50,  stokMinimum: 10 },
  { kodeBarang: 'ATK-003', namaBarang: 'Stapler Joyko',     kategori: 'Perkakas',   satuan: 'pcs', stok: 15,  stokMinimum: 5  },
  { kodeBarang: 'ATK-004', namaBarang: 'Pensil 2B',         kategori: 'Alat Tulis', satuan: 'pcs', stok: 80,  stokMinimum: 15 },
  { kodeBarang: 'ATK-005', namaBarang: 'Spidol Whiteboard', kategori: 'Alat Tulis', satuan: 'pcs', stok: 25,  stokMinimum: 5  },
];

// =============================================================
// Seed Functions
// =============================================================

/**
 * Seed 3 user demo via upsert.
 * Pakai for-of sequential supaya:
 *   1. Output log berurutan (admin -> staff -> petugas).
 *   2. Thread pool bcrypt tidak jenuh (3 hash concurrent vs serial selisih < 200ms).
 */
async function seedUsers() {
  console.log('[Seed] Seeding 3 users...');

  for (const userData of USERS_SEED) {
    const passwordHash = await hashPassword(userData.plainPassword);

    const payload = {
      nama: userData.nama,
      divisi: userData.divisi,
      role: userData.role,
      passwordHash,
      statusAkun: 'AKTIF',
      mustChangePassword: false,
    };

    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: payload,
      create: { email: userData.email, ...payload },
    });

    console.log(`  OK ${user.role.padEnd(7)} | ${user.email.padEnd(20)} | divisi: ${user.divisi}`);
  }
}

/**
 * Seed 5 sample barang via upsert.
 * Unique key: kodeBarang (ATK-001, ATK-002, dst).
 */
async function seedBarang() {
  console.log('[Seed] Seeding 5 barang...');

  for (const barangData of BARANG_SEED) {
    const barang = await prisma.barang.upsert({
      where: { kodeBarang: barangData.kodeBarang },
      update: {
        namaBarang: barangData.namaBarang,
        kategori: barangData.kategori,
        satuan: barangData.satuan,
        stok: barangData.stok,
        stokMinimum: barangData.stokMinimum,
      },
      create: barangData,
    });

    console.log(
      `  OK ${barang.kodeBarang} | ${barang.namaBarang.padEnd(20)} | stok: ${barang.stok} ${barang.satuan} (min: ${barang.stokMinimum})`,
    );
  }
}

// =============================================================
// Main Orchestrator
// =============================================================

async function main() {
  console.log('=== GATK Seed Started ===');
  console.time('[Seed] Total duration');

  await seedUsers();
  await seedBarang();

  console.timeEnd('[Seed] Total duration');
  console.log('=== GATK Seed Completed ===');
}

main()
  .catch((err) => {
    console.error('[Seed] FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
