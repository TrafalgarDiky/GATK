/**
 * test/e2e-stok-log-read.js
 *
 * E2E Step 3.3.6 -- GET /stok/log via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-stok-log-read.js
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
  const kodeBarang = `ATK-LOG-E2E-${suffix}`;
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
            namaBarang: 'Barang E2E Log Read',
            satuan: 'pcs',
            stok: 10,
            stokMinimum: 2,
          },
        });
        barangId = createBarangRes.body.data?.id ?? null;
        eq('[setup] create barang -> 201', 201, createBarangRes.status);

        const tanggal = '2026-05-20T08:00:00.000Z';
        await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId,
            jumlahMasuk: 5,
            sumber: 'Pembelian E2E log',
            tanggal,
          },
        });
        await request(base, 'POST', '/stok/penyesuaian', {
          token: adminToken,
          body: {
            barangId,
            perubahan: -2,
            keterangan: 'Koreksi E2E log',
          },
        });

        // [1] ADMIN list default -> 200 + meta/data
        const listRes = await request(base, 'GET', `/stok/log?barangId=${barangId}`, {
          token: adminToken,
        });
        eq('[1] ADMIN GET /stok/log -> 200', 200, listRes.status);
        eq('[1b] response has meta.total=2', 2, listRes.body.data?.meta?.total);
        eq('[1c] response has data array length 2', 2, listRes.body.data?.data?.length);
        eq(
          '[1d] sorted createdAt DESC',
          true,
          listRes.body.data.data[0].createdAt >= listRes.body.data.data[1].createdAt,
        );

        // [2] filter jenis RESTOCK
        const restockRes = await request(
          base,
          'GET',
          `/stok/log?barangId=${barangId}&jenis=RESTOCK`,
          { token: adminToken },
        );
        eq('[2] filter jenis RESTOCK total=1', 1, restockRes.body.data?.meta?.total);
        eq('[2b] item jenis RESTOCK', 'RESTOCK', restockRes.body.data?.data?.[0]?.jenis);

        // [3] pagination limit=1
        const page1Res = await request(
          base,
          'GET',
          `/stok/log?barangId=${barangId}&page=1&limit=1`,
          { token: adminToken },
        );
        eq('[3] pagination limit=1 data length', 1, page1Res.body.data?.data?.length);
        eq('[3b] pagination totalPages=2', 2, page1Res.body.data?.meta?.totalPages);

        // [4] STAFF -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await request(base, 'GET', '/stok/log', { token: staffToken });
        eq('[4] STAFF GET /stok/log -> 403', 403, staffRes.status);
        eq('[4b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [5] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'GET', '/stok/log');
        eq('[5] GET /stok/log no token -> 401', 401, noTokenRes.status);
        eq('[5b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [6] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-log-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Log Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/stok/log', { token: mustToken });
        eq('[6] mustChangePassword GET /stok/log -> 403', 403, mustRes.status);
        eq(
          '[6b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // [7] invalid query -> 422 VALIDATION_ERROR
        const invalidRes = await request(
          base,
          'GET',
          '/stok/log?limit=999&from=2026-05-21T00:00:00.000Z&to=2026-05-20T00:00:00.000Z',
          { token: adminToken },
        );
        eq('[7] invalid query -> 422', 422, invalidRes.status);
        eq('[7b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', invalidRes.body.error?.code);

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
