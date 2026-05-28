/**
 * test/e2e-stok-penyesuaian.js
 *
 * E2E Step 3.3.4 -- POST /stok/penyesuaian via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-stok-penyesuaian.js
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
  const kodeBarang = `ATK-ADJ-E2E-${suffix}`;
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
            namaBarang: 'Barang E2E Penyesuaian',
            satuan: 'pcs',
            stok: 10,
            stokMinimum: 2,
          },
        });
        barangId = createBarangRes.body.data?.id ?? null;
        eq('[setup] create barang for penyesuaian -> 201', 201, createBarangRes.status);

        // [1] ADMIN penyesuaian tambah -> 201
        const tambahRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: adminToken,
          body: {
            barangId,
            perubahan: 3,
            keterangan: 'Koreksi opname lebih',
          },
        });
        eq('[1] ADMIN POST /stok/penyesuaian tambah -> 201', 201, tambahRes.status);
        eq('[1b] barang.stok=13 (10+3)', 13, tambahRes.body.data?.barang?.stok);
        eq('[1c] logStok.jenis=PENYESUAIAN', 'PENYESUAIAN', tambahRes.body.data?.logStok?.jenis);
        eq('[1d] logStok.perubahan=+3', 3, tambahRes.body.data?.logStok?.perubahan);
        eq('[1e] logStok.referensiId=null', null, tambahRes.body.data?.logStok?.referensiId);

        // [2] ADMIN penyesuaian kurang -> 201
        const kurangRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: adminToken,
          body: {
            barangId,
            perubahan: -2,
            keterangan: 'Koreksi selisih kurang',
          },
        });
        eq('[2] ADMIN POST /stok/penyesuaian kurang -> 201', 201, kurangRes.status);
        eq('[2b] barang.stok=11 (13-2)', 11, kurangRes.body.data?.barang?.stok);
        eq('[2c] logStok.perubahan=-2', -2, kurangRes.body.data?.logStok?.perubahan);

        const barangDb = await prisma.barang.findUnique({ where: { id: barangId } });
        eq('[2d] DB barang.stok persisted 11', 11, barangDb?.stok ?? null);

        // [3] INSUFFICIENT_STOCK -> 409
        const insufficientRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: adminToken,
          body: {
            barangId,
            perubahan: -999,
            keterangan: 'Kurang berlebihan',
          },
        });
        eq('[3] stok negatif -> 409', 409, insufficientRes.status);
        eq(
          '[3b] error code INSUFFICIENT_STOCK',
          'INSUFFICIENT_STOCK',
          insufficientRes.body.error?.code,
        );

        const barangAfterFail = await prisma.barang.findUnique({ where: { id: barangId } });
        eq('[3c] stok unchanged after 409', 11, barangAfterFail?.stok ?? null);

        // [4] unknown barangId -> 404 BARANG_NOT_FOUND
        const notFoundRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: adminToken,
          body: {
            barangId: 'clxxxxxxxxxxxxxxxxxxxxxxxxx',
            perubahan: 1,
            keterangan: 'Test',
          },
        });
        eq('[4] unknown barangId -> 404', 404, notFoundRes.status);
        eq('[4b] error code BARANG_NOT_FOUND', 'BARANG_NOT_FOUND', notFoundRes.body.error?.code);

        // [5] STAFF -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: staffToken,
          body: {
            barangId,
            perubahan: 1,
            keterangan: 'Staff forbidden',
          },
        });
        eq('[5] STAFF POST /stok/penyesuaian -> 403', 403, staffRes.status);
        eq('[5b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [6] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'POST', '/stok/penyesuaian', {
          body: {
            barangId,
            perubahan: 1,
            keterangan: 'No token',
          },
        });
        eq('[6] POST /stok/penyesuaian no token -> 401', 401, noTokenRes.status);
        eq('[6b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [7] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-adj-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Adj Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: mustToken,
          body: {
            barangId,
            perubahan: 1,
            keterangan: 'Must change',
          },
        });
        eq('[7] mustChangePassword POST /stok/penyesuaian -> 403', 403, mustRes.status);
        eq(
          '[7b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // [8] invalid body -> 422 VALIDATION_ERROR
        const invalidRes = await request(base, 'POST', '/stok/penyesuaian', {
          token: adminToken,
          body: {
            barangId,
            perubahan: 0,
            keterangan: '',
          },
        });
        eq('[8] invalid body -> 422', 422, invalidRes.status);
        eq('[8b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', invalidRes.body.error?.code);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        if (barangId) {
          await prisma.logStok.deleteMany({ where: { barangId } });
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
