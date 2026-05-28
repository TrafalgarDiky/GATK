/**
 * test/e2e-user-delete.js
 *
 * E2E Step 3.2.5 -- DELETE /users/:id via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-user-delete.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { deleteUser as deleteUserService } from '../src/services/user.service.js';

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

async function adminCreateUser(base, adminToken, { email, role = 'STAFF' }) {
  return request(base, 'POST', '/users', {
    token: adminToken,
    body: {
      nama: 'E2E Delete Target',
      email,
      divisi: 'HR',
      role,
    },
  });
}

async function main() {
  const app = createApp();
  const ts = Date.now();
  const cleanupEmails = [];
  let permintaanId = null;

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

        const targetEmail = `e2e-del-target-${ts}@gatk.dev`;
        cleanupEmails.push(targetEmail);
        const createRes = await adminCreateUser(base, adminToken, { email: targetEmail });
        const targetId = createRes.body.data?.user?.id;
        total++;
        if (targetId) {
          ok('[setup] target user created for DELETE tests');
          pass++;
        } else {
          fail('[setup] target user created for DELETE tests', '(missing id)');
        }

        const adminUser = await prisma.user.findUnique({ where: { email: 'admin@gatk.dev' } });

        // [1] delete normal user success -> 200
        const deleteRes = await request(base, 'DELETE', `/users/${targetId}`, {
          token: adminToken,
        });
        eq('[1] ADMIN DELETE normal user -> 200', 200, deleteRes.status);
        eq('[1b] delete message', 'User berhasil dihapus.', deleteRes.body.message);

        // [2] DB verify deleted
        const dbDeleted = await prisma.user.findUnique({ where: { id: targetId } });
        eq('[2] DB user removed', null, dbDeleted);
        cleanupEmails.pop();

        // [3] delete missing -> 404 USER_NOT_FOUND
        const missingDel = await request(base, 'DELETE', '/users/clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
        });
        eq('[3] DELETE missing -> 404', 404, missingDel.status);
        eq('[3b] error code USER_NOT_FOUND', 'USER_NOT_FOUND', missingDel.body.error?.code);

        // [4] delete self -> 422 CANNOT_DELETE_SELF
        const selfDel = await request(base, 'DELETE', `/users/${adminUser.id}`, {
          token: adminToken,
        });
        eq('[4] delete self -> 422', 422, selfDel.status);
        eq(
          '[4b] error code CANNOT_DELETE_SELF',
          'CANNOT_DELETE_SELF',
          selfDel.body.error?.code,
        );

        // [5] delete last admin -> 409 LAST_ADMIN
        // Guard di service layer: saat adminCount <= 1, hapus admin non-self diblok.
        // (Tidak bisa diuji via HTTP karena authorize butuh actor ADMIN di DB.)
        const soleAdminEmail = `e2e-del-sole-${ts}@gatk.dev`;
        cleanupEmails.push(soleAdminEmail);

        const soleAdmin = await prisma.user.create({
          data: {
            nama: 'E2E Sole Admin Victim',
            email: soleAdminEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('SoleAdmin1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: false,
          },
        });

        const savedAdminRoles = await prisma.user.findMany({
          where: { role: 'ADMIN', id: { not: soleAdmin.id } },
          select: { id: true, role: true },
        });
        await prisma.user.updateMany({
          where: { role: 'ADMIN', id: { not: soleAdmin.id } },
          data: { role: 'STAFF' },
        });

        let lastAdminErr = null;
        try {
          await deleteUserService(soleAdmin.id, 'clxxxxxxxxxxxxxxxxxxxxxxxxx');
        } catch (err) {
          lastAdminErr = err;
        }
        eq('[5] delete last admin -> LAST_ADMIN', 'LAST_ADMIN', lastAdminErr?.code);
        eq('[5b] delete last admin -> 409', 409, lastAdminErr?.status);

        for (const saved of savedAdminRoles) {
          await prisma.user.update({ where: { id: saved.id }, data: { role: saved.role } });
        }
        await prisma.user.delete({ where: { id: soleAdmin.id } });
        cleanupEmails.pop();

        // [6] delete referenced user -> 409 USER_IN_USE
        const refEmail = `e2e-del-ref-${ts}@gatk.dev`;
        cleanupEmails.push(refEmail);
        const refCreate = await adminCreateUser(base, adminToken, { email: refEmail });
        const refUserId = refCreate.body.data?.user?.id;
        const permintaan = await prisma.permintaan.create({
          data: {
            kodePermintaan: `PR-DEL-${ts}`,
            pemintaId: refUserId,
          },
        });
        permintaanId = permintaan.id;

        const refDel = await request(base, 'DELETE', `/users/${refUserId}`, {
          token: adminToken,
        });
        eq('[6] DELETE referenced user -> 409', 409, refDel.status);
        eq('[6b] error code USER_IN_USE', 'USER_IN_USE', refDel.body.error?.code);
        const dbStillThere = await prisma.user.findUnique({ where: { id: refUserId } });
        eq('[6c] DB user still exists', refUserId, dbStillThere?.id);

        // [7] STAFF delete -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffDel = await request(base, 'DELETE', `/users/${refUserId}`, {
          token: staffToken,
        });
        eq('[7] STAFF DELETE -> 403', 403, staffDel.status);
        eq('[7b] error code FORBIDDEN', 'FORBIDDEN', staffDel.body.error?.code);

        // [8] no token -> 401 MISSING_TOKEN
        const noTokenDel = await request(base, 'DELETE', `/users/${refUserId}`);
        eq('[8] DELETE no token -> 401', 401, noTokenDel.status);
        eq('[8b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenDel.body.error?.code);

        // [9] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-del-must-${ts}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Admin Must Change Delete',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustDel = await request(base, 'DELETE', `/users/${refUserId}`, {
          token: mustToken,
        });
        eq('[9] mustChangePassword DELETE -> 403', 403, mustDel.status);
        eq(
          '[9b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustDel.body.error?.code,
        );

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        if (permintaanId) {
          await prisma.permintaan.delete({ where: { id: permintaanId } });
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
