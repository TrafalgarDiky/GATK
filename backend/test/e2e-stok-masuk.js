/**
 * test/e2e-stok-masuk.js
 *
 * E2E Step 3.3.2 -- POST /stok/masuk via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-stok-masuk.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';

const PADW = 64;
const ok = (n, ...x) => console.log(`  PASS  ${n.padEnd(PADW)}`, ...x);
const fail = (n, ...x) => console.log(`  FAIL  ${n.padEnd(PADW)}`, ...x);

let pass = 0;
let total = 0;

const eq = (name, expect, actual, extra) => {
  total++;
  if (actual === expect) {
    ok(name, extra ?? '');
    pass++;
  } else {
    fail(name, `(expect ${expect}, got ${actual})`, extra ?? '');
  }
};

async function request(base, method, path, { body, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function login(base, email, password) {
  const res = await request(base, 'POST', '/auth/login', {
    body: { email, password },
  });
  return res.body.data?.tokens?.accessToken;
}

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const kodeBarang = `ATK-RST-E2E-${suffix}`;
  /** @type {string | null} */
  let barangId = null;
  const cleanupEmails = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        total++;
        if (adminToken) {
          ok('[setup] admin login token received');
          pass++;
        } else {
          fail('[setup] admin login token received', '(missing)');
        }

        const createBarangRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang,
            namaBarang: 'Barang E2E Restock',
            satuan: 'pcs',
            stok: 10,
            stokMinimum: 2,
          },
        });
        barangId = createBarangRes.body.data?.id ?? null;
        eq('[setup] create barang for restock -> 201', 201, createBarangRes.status);

        const tanggal = '2026-05-20T08:00:00.000Z';

        // [1] ADMIN restock happy path -> 201
        const restockRes = await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId,
            jumlahMasuk: 5,
            sumber: 'Pembelian E2E',
            tanggal,
          },
        });
        eq('[1] ADMIN POST /stok/masuk -> 201', 201, restockRes.status);
        eq('[1b] barang.stok=15 (10+5)', 15, restockRes.body.data?.barang?.stok);
        eq('[1c] logStok.jenis=RESTOCK', 'RESTOCK', restockRes.body.data?.logStok?.jenis);
        eq(
          '[1d] logStok.referensiId=stokMasuk.id',
          restockRes.body.data?.stokMasuk?.id,
          restockRes.body.data?.logStok?.referensiId,
        );

        const barangDb = await prisma.barang.findUnique({ where: { id: barangId } });
        eq('[1e] DB barang.stok persisted 15', 15, barangDb?.stok ?? null);

        // [2] unknown barangId -> 404 BARANG_NOT_FOUND
        const notFoundRes = await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId: 'clxxxxxxxxxxxxxxxxxxxxxxxxx',
            jumlahMasuk: 1,
            sumber: 'Test',
            tanggal,
          },
        });
        eq('[2] unknown barangId -> 404', 404, notFoundRes.status);
        eq('[2b] error code BARANG_NOT_FOUND', 'BARANG_NOT_FOUND', notFoundRes.body.error?.code);

        // [3] STAFF -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await request(base, 'POST', '/stok/masuk', {
          token: staffToken,
          body: {
            barangId,
            jumlahMasuk: 1,
            sumber: 'Staff forbidden',
            tanggal,
          },
        });
        eq('[3] STAFF POST /stok/masuk -> 403', 403, staffRes.status);
        eq('[3b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [4] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'POST', '/stok/masuk', {
          body: {
            barangId,
            jumlahMasuk: 1,
            sumber: 'No token',
            tanggal,
          },
        });
        eq('[4] POST /stok/masuk no token -> 401', 401, noTokenRes.status);
        eq('[4b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [5] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-stok-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Stok Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'POST', '/stok/masuk', {
          token: mustToken,
          body: {
            barangId,
            jumlahMasuk: 1,
            sumber: 'Must change',
            tanggal,
          },
        });
        eq('[5] mustChangePassword POST /stok/masuk -> 403', 403, mustRes.status);
        eq(
          '[5b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // [6] invalid body -> 422 VALIDATION_ERROR
        const invalidRes = await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId,
            jumlahMasuk: 0,
            sumber: '',
            tanggal: 'not-a-date',
          },
        });
        eq('[6] invalid body -> 422', 422, invalidRes.status);
        eq('[6b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', invalidRes.body.error?.code);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        if (barangId) {
          await prisma.logStok.deleteMany({ where: { barangId } });
          await prisma.stokMasuk.deleteMany({ where: { barangId } });
          await prisma.barang.deleteMany({ where: { id: barangId } });
        }
        await prisma.user.deleteMany({ where: { email: { in: cleanupEmails } } });
        server.close();
        await prisma.$disconnect();
        process.exit(pass === total ? 0 : 1);
      } catch (err) {
        reject(err);
      }
    });
  });
}

main().catch(async (err) => {
  console.error('[FATAL]', err);
  await prisma.$disconnect();
  process.exit(1);
});
