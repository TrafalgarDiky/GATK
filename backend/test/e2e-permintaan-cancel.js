/**
 * test/e2e-permintaan-cancel.js
 *
 * E2E Step 4.2 -- POST /permintaan/:id/cancel via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-permintaan-cancel.js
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
  const suffix = Date.now();
  const createdPermintaanIds = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');

        const staffUser = await prisma.user.findUnique({
          where: { email: 'staff@gatk.dev' },
        });
        const adminUser = await prisma.user.findUnique({
          where: { email: 'admin@gatk.dev' },
        });
        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        total++;
        if (staffToken && staffUser && barang) {
          ok('[setup] staff token + seed ready');
          pass++;
        } else {
          fail('[setup] staff token + seed ready', '(missing)');
        }

        if (!staffToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        const createRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: 1 }] },
        });
        const permintaanId = createRes.body.data?.id;
        const kode = createRes.body.data?.kodePermintaan;

        // [1] cancel happy path -> 200
        const cancelRes = await request(base, 'POST', `/permintaan/${permintaanId}/cancel`, {
          token: staffToken,
        });
        eq('[1] STAFF cancel -> 200', 200, cancelRes.status);
        eq('[1b] message mentions kode', true, cancelRes.body.message?.includes(kode));

        const deleted = await prisma.permintaan.findUnique({
          where: { id: permintaanId },
        });
        eq('[1c] row deleted from DB', null, deleted);

        // [2] cancel again -> 404
        const againRes = await request(base, 'POST', `/permintaan/${permintaanId}/cancel`, {
          token: staffToken,
        });
        eq('[2] cancel deleted id -> 404', 404, againRes.status);

        // Permintaan sudah disetujui (tidak boleh cancel)
        const approved = await prisma.permintaan.create({
          data: {
            kodePermintaan: `PR-CANCEL-APR-${suffix}`,
            pemintaId: staffUser.id,
            statusAdmin: 'DISETUJUI_ADMIN',
            approvedBy: adminUser.id,
            approvedAt: new Date(),
            items: {
              create: [{ barangId: barang.id, jumlahDiminta: 1 }],
            },
          },
        });
        createdPermintaanIds.push(approved.id);

        const badStatusRes = await request(base, 'POST', `/permintaan/${approved.id}/cancel`, {
          token: staffToken,
        });
        eq('[3] cancel DISETUJUI_ADMIN -> 422', 422, badStatusRes.status);
        eq(
          '[3b] error INVALID_STATUS_TRANSITION',
          'INVALID_STATUS_TRANSITION',
          badStatusRes.body.error?.code,
        );

        // Permintaan milik admin, staff cancel -> 404
        const other = await prisma.permintaan.create({
          data: {
            kodePermintaan: `PR-CANCEL-OTH-${suffix}`,
            pemintaId: adminUser.id,
            statusAdmin: 'MENUNGGU_ADMIN',
            items: {
              create: [{ barangId: barang.id, jumlahDiminta: 1 }],
            },
          },
        });
        createdPermintaanIds.push(other.id);

        const otherRes = await request(base, 'POST', `/permintaan/${other.id}/cancel`, {
          token: staffToken,
        });
        eq('[4] cancel other peminta -> 404', 404, otherRes.status);

        // [5] ADMIN forbidden -> 403
        const pending = await prisma.permintaan.create({
          data: {
            kodePermintaan: `PR-CANCEL-ADM-${suffix}`,
            pemintaId: staffUser.id,
            statusAdmin: 'MENUNGGU_ADMIN',
            items: {
              create: [{ barangId: barang.id, jumlahDiminta: 1 }],
            },
          },
        });
        createdPermintaanIds.push(pending.id);

        const adminRes = await request(base, 'POST', `/permintaan/${pending.id}/cancel`, {
          token: adminToken,
        });
        eq('[5] ADMIN cancel -> 403', 403, adminRes.status);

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
