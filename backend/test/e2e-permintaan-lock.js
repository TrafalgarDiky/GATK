/**
 * test/e2e-permintaan-lock.js
 *
 * E2E Step 4.3 -- POST/DELETE /permintaan/:id/lock via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-permintaan-lock.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { PERMINTAAN_LOCK_TTL_MS } from '../src/services/permintaan.service.js';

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

async function createPendingPermintaan(staffUserId, barangId, suffix) {
  return prisma.permintaan.create({
    data: {
      kodePermintaan: `PR-LOCK-${suffix}`,
      pemintaId: staffUserId,
      statusAdmin: 'MENUNGGU_ADMIN',
      items: {
        create: [{ barangId, jumlahDiminta: 1 }],
      },
    },
  });
}

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const createdPermintaanIds = [];
  let secondAdminId = null;

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');

        const adminUser = await prisma.user.findUnique({
          where: { email: 'admin@gatk.dev' },
        });
        const staffUser = await prisma.user.findUnique({
          where: { email: 'staff@gatk.dev' },
        });
        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        // Admin kedua untuk test bentrok lock
        const secondAdminEmail = `e2e-admin2-${suffix}@gatk.dev`;
        const secondAdmin = await prisma.user.create({
          data: {
            nama: 'Admin Lock Test 2',
            email: secondAdminEmail,
            divisi: 'IT',
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: false,
            passwordHash: adminUser.passwordHash,
          },
        });
        secondAdminId = secondAdmin.id;

        const admin2Token = await login(base, secondAdminEmail, 'Admin123!');

        total++;
        if (adminToken && admin2Token && staffUser && barang) {
          ok('[setup] admins + seed ready');
          pass++;
        } else {
          fail('[setup] admins + seed ready', '(missing)');
        }

        if (!adminToken || !staffUser || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        const permintaan = await createPendingPermintaan(staffUser.id, barang.id, suffix);
        createdPermintaanIds.push(permintaan.id);

        // [1] admin lock -> 200
        const lockRes = await request(base, 'POST', `/permintaan/${permintaan.id}/lock`, {
          token: adminToken,
        });
        eq('[1] ADMIN lock -> 200', 200, lockRes.status);
        eq('[1b] assignedAdminId set', adminUser.id, lockRes.body.data?.assignedAdminId);
        eq('[1c] lockedAt present', true, lockRes.body.data?.lockedAt !== null);

        // [2] admin lain lock saat masih aktif -> 409
        const conflictRes = await request(base, 'POST', `/permintaan/${permintaan.id}/lock`, {
          token: admin2Token,
        });
        eq('[2] other admin lock -> 409', 409, conflictRes.status);
        eq(
          '[2b] PERMINTAAN_LOCKED_BY_OTHER',
          'PERMINTAAN_LOCKED_BY_OTHER',
          conflictRes.body.error?.code,
        );

        // [3] holder unlock -> 200
        const unlockRes = await request(base, 'DELETE', `/permintaan/${permintaan.id}/lock`, {
          token: adminToken,
        });
        eq('[3] holder unlock -> 200', 200, unlockRes.status);
        eq('[3b] lock cleared', null, unlockRes.body.data?.assignedAdminId);

        // [4] lock lagi, lalu admin lain unlock saat masih aktif -> 403
        await request(base, 'POST', `/permintaan/${permintaan.id}/lock`, {
          token: adminToken,
        });
        const forbiddenUnlock = await request(
          base,
          'DELETE',
          `/permintaan/${permintaan.id}/lock`,
          { token: admin2Token },
        );
        eq('[4] non-holder unlock active -> 403', 403, forbiddenUnlock.status);

        // [5] simulasi lock expired -> admin lain boleh unlock
        const expiredAt = new Date(Date.now() - PERMINTAAN_LOCK_TTL_MS - 60_000);
        await prisma.permintaan.update({
          where: { id: permintaan.id },
          data: { lockedAt: expiredAt },
        });

        const expiredUnlock = await request(
          base,
          'DELETE',
          `/permintaan/${permintaan.id}/lock`,
          { token: admin2Token },
        );
        eq('[5] other admin unlock expired -> 200', 200, expiredUnlock.status);

        // [6] unlock tanpa lock -> 422
        const notLockedRes = await request(
          base,
          'DELETE',
          `/permintaan/${permintaan.id}/lock`,
          { token: adminToken },
        );
        eq('[6] unlock when not locked -> 422', 422, notLockedRes.status);
        eq(
          '[6b] PERMINTAAN_NOT_LOCKED',
          'PERMINTAAN_NOT_LOCKED',
          notLockedRes.body.error?.code,
        );

        // [7] STAFF lock -> 403
        const staffLockRes = await request(base, 'POST', `/permintaan/${permintaan.id}/lock`, {
          token: staffToken,
        });
        eq('[7] STAFF lock -> 403', 403, staffLockRes.status);

        console.log(`\n=== ${pass}/${total} passed ===`);
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        for (const id of createdPermintaanIds) {
          await prisma.permintaan.delete({ where: { id } }).catch(() => {});
        }
        if (secondAdminId) {
          await prisma.user.delete({ where: { id: secondAdminId } }).catch(() => {});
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
