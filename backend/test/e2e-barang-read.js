/**
 * test/e2e-barang-read.js
 *
 * E2E Step 3.1.1b -- GET /barang & GET /barang/:id via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-barang-read.js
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

        // [1] default list -> 200 + meta
        const listRes = await request(base, 'GET', '/barang', { token: adminToken });
        eq('[1] GET /barang default -> 200', 200, listRes.status);
        eq('[1b] response has meta.total', true, typeof listRes.body.data?.meta?.total === 'number');
        eq('[1c] response has data array', true, Array.isArray(listRes.body.data?.data));
        eq('[1d] meta.total >= 5 (seed)', true, listRes.body.data.meta.total >= 5);

        const sampleId = listRes.body.data.data[0]?.id;
        total++;
        if (sampleId) {
          ok('[1e] sample barang id from list');
          pass++;
        } else {
          fail('[1e] sample barang id from list', '(missing)');
        }

        // [2] search=pulpen -> filtered
        const searchRes = await request(base, 'GET', '/barang?search=pulpen', { token: adminToken });
        eq('[2] GET /barang?search=pulpen -> 200', 200, searchRes.status);
        eq('[2b] search finds Pulpen Standard', 1, searchRes.body.data?.data?.length);
        eq(
          '[2c] matched kode ATK-001',
          'ATK-001',
          searchRes.body.data?.data?.[0]?.kodeBarang,
        );

        // [3] lowStock=true -> filtered (set ATK-003 stok below minimum for test)
        const atk003 = await prisma.barang.findUnique({ where: { kodeBarang: 'ATK-003' } });
        const originalStok = atk003.stok;
        await prisma.barang.update({
          where: { kodeBarang: 'ATK-003' },
          data: { stok: 3 },
        });

        const lowRes = await request(base, 'GET', '/barang?lowStock=true', { token: adminToken });
        eq('[3] GET /barang?lowStock=true -> 200', 200, lowRes.status);
        total++;
        const lowItems = lowRes.body.data?.data ?? [];
        if (lowItems.length >= 1 && lowItems.every((b) => b.stok <= b.stokMinimum)) {
          ok('[3b] lowStock filter stok <= stokMinimum');
          pass++;
        } else {
          fail('[3b] lowStock filter stok <= stokMinimum', `count=${lowItems.length}`);
        }
        total++;
        if (lowItems.some((b) => b.kodeBarang === 'ATK-003')) {
          ok('[3c] lowStock includes ATK-003 after stok=3');
          pass++;
        } else {
          fail('[3c] lowStock includes ATK-003 after stok=3');
        }

        await prisma.barang.update({
          where: { kodeBarang: 'ATK-003' },
          data: { stok: originalStok },
        });

        // [4] get by id valid -> 200
        const detailRes = await request(base, 'GET', `/barang/${sampleId}`, { token: adminToken });
        eq('[4] GET /barang/:id valid -> 200', 200, detailRes.status);
        eq('[4b] detail id matches', sampleId, detailRes.body.data?.id);

        // [5] invalid id -> 404 BARANG_NOT_FOUND
        const missingRes = await request(base, 'GET', '/barang/clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
        });
        eq('[5] GET /barang/:id missing -> 404', 404, missingRes.status);
        eq('[5b] error code BARANG_NOT_FOUND', 'BARANG_NOT_FOUND', missingRes.body.error?.code);

        // [6] STAFF access -> 200
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffListRes = await request(base, 'GET', '/barang', { token: staffToken });
        eq('[6] STAFF GET /barang -> 200', 200, staffListRes.status);

        // [7] no token -> 401
        const noTokenRes = await request(base, 'GET', '/barang');
        eq('[7] GET /barang no token -> 401', 401, noTokenRes.status);
        eq('[7b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [8] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-barang-must-${Date.now()}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Barang Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'STAFF',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/barang', { token: mustToken });
        eq('[8] mustChangePassword GET /barang -> 403', 403, mustRes.status);
        eq(
          '[8b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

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
