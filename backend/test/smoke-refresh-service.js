/**
 * Smoke test Step 2.4.1a -- refreshSchema + refreshAccessToken (service layer only).
 * Run: node test/smoke-refresh-service.js
 */
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import prisma from '../src/config/prisma.js';
import { refreshSchema } from '../src/validators/auth.schema.js';
import { login, refreshAccessToken } from '../src/services/auth.service.js';
import { verifyAccessToken } from '../src/utils/jwt.js';
import { hashPassword } from '../src/utils/password.js';
import { AppError } from '../src/utils/app-error.js';

const PADW = 60;
const ok = (n) => console.log(`  PASS  ${n.padEnd(PADW)}`);
const fail = (n, msg) => console.log(`  FAIL  ${n.padEnd(PADW)} ${msg}`);

let pass = 0;
let total = 0;

function assert(name, condition, msg = '') {
  total++;
  if (condition) {
    ok(name);
    pass++;
  } else {
    fail(name, msg);
  }
}

async function expectAppError(name, fn, expectedCode) {
  total++;
  try {
    await fn();
    fail(name, `(expect ${expectedCode}, got no error)`);
  } catch (err) {
    if (err instanceof AppError && err.code === expectedCode) {
      ok(name);
      pass++;
    } else {
      fail(name, `(expect ${expectedCode}, got ${err?.code ?? err?.name})`);
    }
  }
}

async function main() {
  console.log('[smoke] Step 2.4.1a -- refreshSchema + refreshAccessToken\n');

  // --- refreshSchema ---
  const parsed = refreshSchema.parse({ refreshToken: 'eyJ.test.token' });
  assert('refreshSchema accepts non-empty token', parsed.refreshToken === 'eyJ.test.token');

  let schemaThrew = false;
  try {
    refreshSchema.parse({ refreshToken: '' });
  } catch {
    schemaThrew = true;
  }
  assert('refreshSchema rejects empty token', schemaThrew);

  // --- refreshAccessToken happy path (seed admin) ---
  const loginResult = await login({
    email: 'admin@gatk.dev',
    password: 'Admin123!',
  });
  const { refreshToken } = loginResult.tokens;
  assert('login returns refreshToken', typeof refreshToken === 'string' && refreshToken.length > 20);

  const refreshed = await refreshAccessToken(refreshToken);
  assert('refresh returns accessToken only', typeof refreshed.accessToken === 'string');
  assert('refresh does not return refreshToken', refreshed.refreshToken === undefined);

  const decoded = verifyAccessToken(refreshed.accessToken);
  assert('new accessToken sub matches user', decoded.sub === loginResult.user.id);

  // --- invalid refresh token ---
  try {
    await refreshAccessToken('not-a-valid-jwt');
    assert('invalid refresh throws JsonWebTokenError', false, 'no throw');
  } catch (err) {
    assert('invalid refresh throws JsonWebTokenError', err.name === 'JsonWebTokenError');
  }

  // --- user deleted ---
  const ghostEmail = `ghost-${Date.now()}@gatk.dev`;
  const ghost = await prisma.user.create({
    data: {
      nama: 'Ghost Refresh',
      email: ghostEmail,
      divisi: 'IT',
      passwordHash: await hashPassword('Ghost1234'),
      role: 'STAFF',
      statusAkun: 'AKTIF',
      mustChangePassword: false,
    },
  });
  const ghostLogin = await login({ email: ghostEmail, password: 'Ghost1234' });
  await prisma.user.delete({ where: { id: ghost.id } });
  await expectAppError(
    'deleted user refresh -> USER_NOT_FOUND',
    () => refreshAccessToken(ghostLogin.tokens.refreshToken),
    'USER_NOT_FOUND',
  );

  // --- non-AKTIF user ---
  const pendingEmail = `pending-${Date.now()}@gatk.dev`;
  await prisma.user.create({
    data: {
      nama: 'Pending Refresh',
      email: pendingEmail,
      divisi: 'HR',
      passwordHash: await hashPassword('Pending123'),
      role: 'STAFF',
      statusAkun: 'BELUM_VERIFIKASI',
      mustChangePassword: false,
    },
  });
  // login blocked for BELUM_VERIFIKASI -- sign refresh manually with valid payload
  const pendingUser = await prisma.user.findUnique({ where: { email: pendingEmail } });
  const fakeRefresh = jwt.sign(
    { sub: pendingUser.id, role: pendingUser.role },
    process.env.JWT_REFRESH_SECRET,
    { algorithm: 'HS256', expiresIn: '7d', issuer: 'gatk-api' },
  );
  await expectAppError(
    'BELUM_VERIFIKASI refresh -> ACCOUNT_NOT_ACTIVE',
    () => refreshAccessToken(fakeRefresh),
    'ACCOUNT_NOT_ACTIVE',
  );

  // --- mustChangePassword=true still OK ---
  const mustEmail = `must-refresh-${Date.now()}@gatk.dev`;
  await prisma.user.create({
    data: {
      nama: 'Must Refresh',
      email: mustEmail,
      divisi: 'IT',
      passwordHash: await hashPassword('InitPass1'),
      role: 'STAFF',
      statusAkun: 'AKTIF',
      mustChangePassword: true,
    },
  });
  const mustLogin = await login({ email: mustEmail, password: 'InitPass1' });
  const mustRefreshed = await refreshAccessToken(mustLogin.tokens.refreshToken);
  assert('mustChangePassword user can refresh', typeof mustRefreshed.accessToken === 'string');

  // cleanup temp users
  await prisma.user.deleteMany({
    where: { email: { in: [pendingEmail, mustEmail] } },
  });

  console.log(`\n[result] ${pass}/${total} passed`);
  await prisma.$disconnect();
  process.exit(pass === total ? 0 : 1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
