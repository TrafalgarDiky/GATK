/**
 * test/e2e-permintaan-create.js
 *
 * E2E Step 4.1a -- POST /permintaan via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-permintaan-create.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';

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
  const createdPermintaanIds = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');

        total++;
        if (staffToken) {
          ok('[setup] staff login token received');
          pass++;
        } else {
          fail('[setup] staff login token received', '(missing)');
        }

        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        total++;
        if (barang) {
          ok('[setup] seed barang ATK-001 found');
          pass++;
        } else {
          fail('[setup] seed barang ATK-001 found', '(missing -- run db:seed)');
        }

        if (!staffToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        // [1] STAFF create happy path -> 201
        const createRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: {
            items: [{ barangId: barang.id, jumlahDiminta: 2 }],
          },
        });

        eq('[1] STAFF POST /permintaan -> 201', 201, createRes.status);
        eq('[1b] statusAdmin MENUNGGU_ADMIN', 'MENUNGGU_ADMIN', createRes.body.data?.statusAdmin);
        eq('[1c] has kode PR-YYYY-NNN', true, /^PR-\d{4}-\d{3}$/.test(createRes.body.data?.kodePermintaan ?? ''));
        eq('[1d] items length 1', 1, createRes.body.data?.items?.length);
        eq('[1e] item has barang summary', 'ATK-001', createRes.body.data?.items?.[0]?.barang?.kodeBarang);

        if (createRes.body.data?.id) {
          createdPermintaanIds.push(createRes.body.data.id);
        }

        // [2] duplicate barangId in items -> 422
        const dupItemRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: {
            items: [
              { barangId: barang.id, jumlahDiminta: 1 },
              { barangId: barang.id, jumlahDiminta: 3 },
            ],
          },
        });
        eq('[2] duplicate barangId -> 422', 422, dupItemRes.status);

        // [3] jumlah melebihi stok -> 409
        const overRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: {
            items: [{ barangId: barang.id, jumlahDiminta: barang.stok + 1 }],
          },
        });
        eq('[3] insufficient stock -> 409', 409, overRes.status);
        eq('[3b] error code INSUFFICIENT_STOCK', 'INSUFFICIENT_STOCK', overRes.body.error?.code);

        // [4] ADMIN forbidden -> 403
        const adminRes = await request(base, 'POST', '/permintaan', {
          token: adminToken,
          body: {
            items: [{ barangId: barang.id, jumlahDiminta: 1 }],
          },
        });
        eq('[4] ADMIN POST /permintaan -> 403', 403, adminRes.status);

        // [5] empty items -> 422
        const emptyRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [] },
        });
        eq('[5] empty items -> 422', 422, emptyRes.status);

        console.log(`\n=== ${pass}/${total} passed ===`);
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        for (const id of createdPermintaanIds) {
          await prisma.permintaan.delete({ where: { id } }).catch(() => {});
        }
        server.close();
        await prisma.$disconnect();
      }
    });
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
