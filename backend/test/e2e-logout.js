/**
 * test/e2e-logout.js
 *
 * E2E smoke test Step 2.4.2 -- POST /auth/logout via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-logout.js
 */
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { env } from '../src/config/env.js';

const PADW = 58;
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

function signAccessToken(sub, role) {
  return jwt.sign({ sub, role }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1d',
    issuer: 'gatk-api',
  });
}

async function main() {
  const app = createApp();
  const cleanupEmails = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        // [1] no token -> 401 MISSING_TOKEN
        const r1 = await request(base, 'POST', '/auth/logout');
        eq('[1] no token -> 401', 401, r1.status, `code=${r1.body.error?.code}`);
        eq('[1b] error code MISSING_TOKEN', 'MISSING_TOKEN', r1.body.error?.code);

        // [2] valid token -> 200
        const loginRes = await request(base, 'POST', '/auth/login', {
          body: { email: 'admin@gatk.dev', password: 'Admin123!' },
        });
        const adminToken = loginRes.body.data?.tokens?.accessToken;
        const r2 = await request(base, 'POST', '/auth/logout', { token: adminToken });
        eq('[2] valid token -> 200', 200, r2.status, `msg=${r2.body.message}`);
        eq('[2b] message Logout berhasil.', 'Logout berhasil.', r2.body.message);

        // [3] invalid token -> 401 INVALID_TOKEN
        const r3 = await request(base, 'POST', '/auth/logout', { token: 'not-a-valid-jwt' });
        eq('[3] invalid token -> 401', 401, r3.status, `code=${r3.body.error?.code}`);
        eq('[3b] error code INVALID_TOKEN', 'INVALID_TOKEN', r3.body.error?.code);

        // [4] mustChangePassword=true -> 200
        const mustEmail = `e2e-logout-must-${Date.now()}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Logout Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'STAFF',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustLogin = await request(base, 'POST', '/auth/login', {
          body: { email: mustEmail, password: 'InitPass1' },
        });
        const mustToken = mustLogin.body.data?.tokens?.accessToken;
        const r4 = await request(base, 'POST', '/auth/logout', { token: mustToken });
        eq('[4] mustChangePassword=true -> 200', 200, r4.status, `msg=${r4.body.message}`);

        // [5] DITOLAK -> 200 (authenticate-only, no requireActiveAccount)
        const ditolakEmail = `e2e-logout-ditolak-${Date.now()}@gatk.dev`;
        cleanupEmails.push(ditolakEmail);
        const ditolakUser = await prisma.user.create({
          data: {
            nama: 'E2E Logout Ditolak',
            email: ditolakEmail,
            divisi: 'HR',
            passwordHash: await hashPassword('Ditolak123'),
            role: 'STAFF',
            statusAkun: 'DITOLAK',
            mustChangePassword: false,
          },
        });
        const ditolakToken = signAccessToken(ditolakUser.id, ditolakUser.role);
        const r5 = await request(base, 'POST', '/auth/logout', { token: ditolakToken });
        eq('[5] DITOLAK user -> 200', 200, r5.status, `statusAkun=DITOLAK`);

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
