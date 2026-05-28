/**
 * test/e2e-dashboard-admin.js
 *
 * E2E Step 6.1 -- GET /dashboard/admin via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-dashboard-admin.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { countLowStockBarang } from '../src/services/barang.service.js';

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

function isNonNegInt(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

async function main() {
  const app = createApp();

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
          fail('[setup] admin login token received');
        }

        const staffUser = await prisma.user.findFirst({
          where: { role: 'STAFF', statusAkun: 'AKTIF' },
        });
        const petugasUser = await prisma.user.findFirst({
          where: { role: 'PETUGAS', statusAkun: 'AKTIF' },
        });

        // [1] ADMIN GET /dashboard/admin -> 200
        const adminRes = await request(base, 'GET', '/dashboard/admin', {
          token: adminToken,
        });
        eq('[1] ADMIN GET /dashboard/admin -> 200', 200, adminRes.status);

        const data = adminRes.body.data;
        total++;
        if (adminRes.body.success && data?.inventory && data?.permintaan) {
          ok('[1b] response shape inventory + permintaan');
          pass++;
        } else {
          fail('[1b] response shape inventory + permintaan');
        }

        total++;
        if (data?.stockMovement?.byJenis && data?.delivery) {
          ok('[1c] response shape stockMovement + delivery');
          pass++;
        } else {
          fail('[1c] response shape stockMovement + delivery');
        }

        total++;
        if (
          isNonNegInt(data?.inventory?.skuCount) &&
          isNonNegInt(data?.inventory?.totalUnit) &&
          isNonNegInt(data?.inventory?.lowStockCount)
        ) {
          ok('[1d] inventory counts are non-negative integers');
          pass++;
        } else {
          fail('[1d] inventory counts are non-negative integers');
        }

        const expectedLow = await countLowStockBarang();
        eq(
          '[1e] lowStockCount matches countLowStockBarang()',
          expectedLow,
          data?.inventory?.lowStockCount,
        );

        total++;
        const jenisKeys = Object.keys(data?.stockMovement?.byJenis ?? {}).sort();
        const expectJenis = [
          'PENYESUAIAN',
          'PERMINTAAN_DISETUJUI',
          'RESTOCK',
        ].sort();
        if (JSON.stringify(jenisKeys) === JSON.stringify(expectJenis)) {
          ok('[1f] stockMovement.byJenis has all JenisLogStok keys');
          pass++;
        } else {
          fail('[1f] stockMovement.byJenis has all JenisLogStok keys', jenisKeys.join(','));
        }

        eq('[1g] stockMovement.windowDays = 7', 7, data?.stockMovement?.windowDays);

        // [2] STAFF -> 403
        if (staffUser) {
          const staffToken = await login(base, staffUser.email, 'Staff123!');
          const staffRes = await request(base, 'GET', '/dashboard/admin', {
            token: staffToken,
          });
          eq('[2] STAFF GET /dashboard/admin -> 403', 403, staffRes.status);
        } else {
          ok('[2] STAFF skip (no aktif staff in seed)');
          pass++;
          total++;
        }

        // [3] PETUGAS -> 403
        if (petugasUser) {
          const petugasToken = await login(base, petugasUser.email, 'Petugas123!');
          const petugasRes = await request(base, 'GET', '/dashboard/admin', {
            token: petugasToken,
          });
          eq('[3] PETUGAS GET /dashboard/admin -> 403', 403, petugasRes.status);
        } else {
          ok('[3] PETUGAS skip (no aktif petugas in seed)');
          pass++;
          total++;
        }

        // [4] no token -> 401
        const noTokenRes = await request(base, 'GET', '/dashboard/admin');
        eq('[4] no token -> 401', 401, noTokenRes.status);

        console.log(`\n${pass}/${total} assertions passed`);
        if (pass !== total) process.exitCode = 1;
      } catch (err) {
        console.error(err);
        process.exitCode = 1;
      } finally {
        server.close(() => resolve());
      }
    });
    server.on('error', reject);
  });

  await prisma.$disconnect();
}

main();
