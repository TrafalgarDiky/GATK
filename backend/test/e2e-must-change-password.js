/**
 * test/e2e-must-change-password.js
 *
 * E2E smoke test Step 2.3.4 -- full mustChangePassword lifecycle.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-must-change-password.js
 *
 * Skenario:
 *   1. User mustChangePassword=true login sukses
 *   2. Hit protected business endpoint -> 403 PASSWORD_CHANGE_REQUIRED
 *   3. GET /auth/me -> 200 (whitelist)
 *   4. POST /auth/change-password -> 200
 *   5. Hit protected endpoint (token lama) -> 200 (authenticate re-fetch DB)
 *   6. Login password baru -> 200
 *   7. Login password lama -> 401 INVALID_CREDENTIALS
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';

const INIT_PASSWORD = 'InitPass1';
const NEW_PASSWORD = 'NewPass456';

const PADW = 74;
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

async function main() {
  const email = `e2e-must-${Date.now()}@gatk.dev`;

  const user = await prisma.user.create({
    data: {
      nama: 'E2E Must Change',
      email,
      divisi: 'IT',
      passwordHash: await hashPassword(INIT_PASSWORD),
      role: 'STAFF',
      statusAkun: 'AKTIF',
      mustChangePassword: true,
    },
  });

  const app = createApp();

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        // [1] Login sukses walau mustChangePassword=true
        const r1 = await request(base, 'POST', '/auth/login', {
          body: { email, password: INIT_PASSWORD },
        });
        eq('[1] Login mustChangePassword=true -> 200', 200, r1.status, `mustChange=${r1.body.data?.user?.mustChangePassword}`);
        const token = r1.body.data?.tokens?.accessToken;
        if (!token) {
          fail('[1b] accessToken missing from login response');
          total++;
        } else {
          total++;
          ok('[1b] accessToken received');
          pass++;
        }

        // [2] Protected business endpoint blocked
        const r2 = await request(base, 'GET', '/dev/protected-demo', { token });
        eq(
          '[2] Protected demo mustChange=true -> 403 PASSWORD_CHANGE_REQUIRED',
          403,
          r2.status,
          `code=${r2.body.error?.code}`,
        );

        // [3] Whitelist /auth/me
        const r3 = await request(base, 'GET', '/auth/me', { token });
        eq('[3] GET /auth/me (whitelist) -> 200', 200, r3.status, `mustChange=${r3.body.data?.mustChangePassword}`);

        // [4] Whitelist /auth/change-password
        const r4 = await request(base, 'POST', '/auth/change-password', {
          token,
          body: { currentPassword: INIT_PASSWORD, newPassword: NEW_PASSWORD },
        });
        eq('[4] POST /auth/change-password -> 200', 200, r4.status, `msg=${r4.body.message}`);

        // [5] Same token, business endpoint now OK (authenticate re-fetch DB)
        const r5 = await request(base, 'GET', '/dev/protected-demo', { token });
        eq(
          '[5] Protected demo (token lama, DB sudah fresh) -> 200',
          200,
          r5.status,
          `data.ok=${r5.body.data?.ok}`,
        );

        // [6] Login password baru
        const r6 = await request(base, 'POST', '/auth/login', {
          body: { email, password: NEW_PASSWORD },
        });
        eq('[6] Login password baru -> 200', 200, r6.status, `role=${r6.body.data?.user?.role}`);

        // [7] Login password lama -> 401
        const r7 = await request(base, 'POST', '/auth/login', {
          body: { email, password: INIT_PASSWORD },
        });
        eq('[7] Login password lama -> 401 INVALID_CREDENTIALS', 401, r7.status, `code=${r7.body.error?.code}`);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        await prisma.user.delete({ where: { id: user.id } });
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
