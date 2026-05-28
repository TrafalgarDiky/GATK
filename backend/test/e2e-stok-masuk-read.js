/**
 * test/e2e-stok-masuk-read.js
 *
 * E2E Step 3.3.8 -- GET /stok/masuk via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-stok-masuk-read.js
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
  const kodeBarang = `ATK-SM-E2E-${suffix}`;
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
            namaBarang: 'Barang E2E Stok Masuk Read',
            satuan: 'pcs',
            stok: 10,
            stokMinimum: 2,
          },
        });
        barangId = createBarangRes.body.data?.id ?? null;
        eq('[setup] create barang -> 201', 201, createBarangRes.status);

        await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId,
            jumlahMasuk: 5,
            sumber: 'Pembelian lama',
            tanggal: '2026-05-10T08:00:00.000Z',
          },
        });
        await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId,
            jumlahMasuk: 3,
            sumber: 'Pembelian baru',
            tanggal: '2026-05-20T08:00:00.000Z',
          },
        });

        // [1] ADMIN GET /stok/masuk -> 200 + meta
        const listRes = await request(base, 'GET', `/stok/masuk?barangId=${barangId}`, {
          token: adminToken,
        });
        eq('[1] ADMIN GET /stok/masuk -> 200', 200, listRes.status);
        eq('[1b] response has meta.total=2', 2, listRes.body.data?.meta?.total);
        eq('[1c] response has data array length 2', 2, listRes.body.data?.data?.length);

        // [2] pagination page1/page2 berbeda
        const page1Res = await request(
          base,
          'GET',
          `/stok/masuk?barangId=${barangId}&page=1&limit=1`,
          { token: adminToken },
        );
        const page2Res = await request(
          base,
          'GET',
          `/stok/masuk?barangId=${barangId}&page=2&limit=1`,
          { token: adminToken },
        );
        eq('[2] pagination page1 data length=1', 1, page1Res.body.data?.data?.length);
        eq('[2b] pagination page2 data length=1', 1, page2Res.body.data?.data?.length);
        eq(
          '[2c] pagination page1/page2 different ids',
          true,
          page1Res.body.data.data[0].id !== page2Res.body.data.data[0].id,
        );

        // [3] filter barangId
        eq('[3] filter barangId total=2', 2, listRes.body.data?.meta?.total);

        // [4] filter from/to
        const rangeRes = await request(
          base,
          'GET',
          `/stok/masuk?barangId=${barangId}&from=2026-05-15T00:00:00.000Z&to=2026-05-31T23:59:59.999Z`,
          { token: adminToken },
        );
        eq('[4] filter from/to total=1', 1, rangeRes.body.data?.meta?.total);
        eq('[4b] filter from/to sumber', 'Pembelian baru', rangeRes.body.data?.data?.[0]?.sumber);

        // [5] sort tanggal DESC
        eq(
          '[5] sorted tanggal DESC',
          true,
          listRes.body.data.data[0].tanggal >= listRes.body.data.data[1].tanggal,
        );

        // [6] unknown barangId -> total=0 + []
        const emptyRes = await request(
          base,
          'GET',
          '/stok/masuk?barangId=clxxxxxxxxxxxxxxxxxxxxxxxxx',
          { token: adminToken },
        );
        eq('[6] unknown barangId total=0', 0, emptyRes.body.data?.meta?.total);
        eq('[6b] unknown barangId empty data', 0, emptyRes.body.data?.data?.length);

        // [7] STAFF -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await request(base, 'GET', '/stok/masuk', { token: staffToken });
        eq('[7] STAFF GET /stok/masuk -> 403', 403, staffRes.status);
        eq('[7b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [8] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'GET', '/stok/masuk');
        eq('[8] GET /stok/masuk no token -> 401', 401, noTokenRes.status);
        eq('[8b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [9] mustChangePassword -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-sm-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Stok Masuk Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/stok/masuk', { token: mustToken });
        eq('[9] mustChangePassword GET /stok/masuk -> 403', 403, mustRes.status);
        eq(
          '[9b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // [10] invalid date range -> 422 VALIDATION_ERROR
        const invalidRes = await request(
          base,
          'GET',
          '/stok/masuk?from=2026-05-21T00:00:00.000Z&to=2026-05-20T00:00:00.000Z',
          { token: adminToken },
        );
        eq('[10] invalid date range -> 422', 422, invalidRes.status);
        eq('[10b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', invalidRes.body.error?.code);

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
