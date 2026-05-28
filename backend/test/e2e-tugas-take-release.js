/**
 * test/e2e-tugas-take-release.js
 *
 * E2E Step 5.2 -- POST /tugas/:id/take & /release via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-tugas-take-release.js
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

async function approvePermintaan(base, staffToken, adminToken, barangId) {
  const createRes = await request(base, 'POST', '/permintaan', {
    token: staffToken,
    body: { items: [{ barangId, jumlahDiminta: 1 }] },
  });

  const permintaanId = createRes.body.data?.id;
  await request(base, 'POST', `/permintaan/${permintaanId}/lock`, {
    token: adminToken,
  });
  await request(base, 'POST', `/permintaan/${permintaanId}/approve`, {
    token: adminToken,
  });

  const tugas = await prisma.tugasPetugas.findUnique({
    where: { permintaanId },
  });

  return { permintaanId, tugasId: tugas?.id };
}

async function main() {
  const app = createApp();
  const createdPermintaanIds = [];
  let stokRestore = null;
  let secondPetugasId = null;

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        const petugasUser = await prisma.user.findUnique({
          where: { email: 'petugas@gatk.dev' },
        });
        const adminUser = await prisma.user.findUnique({
          where: { email: 'admin@gatk.dev' },
        });
        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        const secondPetugas = await prisma.user.create({
          data: {
            nama: 'Petugas Take Race',
            email: `e2e-petugas-take-${Date.now()}@gatk.dev`,
            divisi: 'GA',
            role: 'PETUGAS',
            statusAkun: 'AKTIF',
            mustChangePassword: false,
            passwordHash: adminUser.passwordHash,
          },
        });
        secondPetugasId = secondPetugas.id;
        const petugas2Token = await login(
          base,
          secondPetugas.email,
          'Admin123!',
        );

        total++;
        if (petugasToken && petugasUser && barang) {
          ok('[setup] tokens + seed ready');
          pass++;
        } else {
          fail('[setup] tokens + seed ready', '(missing)');
        }

        if (!petugasToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        stokRestore = { barangId: barang.id, stok: barang.stok };

        const approved = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
        );
        createdPermintaanIds.push(approved.permintaanId);

        // [1] take happy path
        const takeRes = await request(base, 'POST', `/tugas/${approved.tugasId}/take`, {
          token: petugasToken,
        });
        eq('[1] take -> 200', 200, takeRes.status);
        eq('[1b] status DIAMBIL', 'DIAMBIL', takeRes.body.data?.statusTugas);
        eq('[1c] petugasId set', petugasUser.id, takeRes.body.data?.petugasId);

        // [2] take again -> 409
        const takeAgain = await request(base, 'POST', `/tugas/${approved.tugasId}/take`, {
          token: petugas2Token,
        });
        eq('[2] take again -> 409', 409, takeAgain.status);
        eq(
          '[2b] TUGAS_ALREADY_TAKEN',
          'TUGAS_ALREADY_TAKEN',
          takeAgain.body.error?.code,
        );

        // [3] release -> MENUNGGU
        const releaseRes = await request(
          base,
          'POST',
          `/tugas/${approved.tugasId}/release`,
          { token: petugasToken },
        );
        eq('[3] release -> 200', 200, releaseRes.status);
        eq('[3b] status MENUNGGU', 'MENUNGGU', releaseRes.body.data?.statusTugas);
        eq('[3c] petugasId cleared', null, releaseRes.body.data?.petugasId);

        // [4] release when not owner (after petugas2 takes)
        await request(base, 'POST', `/tugas/${approved.tugasId}/take`, {
          token: petugas2Token,
        });

        const forbiddenRelease = await request(
          base,
          'POST',
          `/tugas/${approved.tugasId}/release`,
          { token: petugasToken },
        );
        eq('[4] release not owner -> 403', 403, forbiddenRelease.status);

        // [5] release when SEDANG_DIANTAR -> 422
        await prisma.tugasPetugas.update({
          where: { id: approved.tugasId },
          data: { statusTugas: 'SEDANG_DIANTAR' },
        });

        const badRelease = await request(
          base,
          'POST',
          `/tugas/${approved.tugasId}/release`,
          { token: petugas2Token },
        );
        eq('[5] release SEDANG_DIANTAR -> 422', 422, badRelease.status);

        // [6] ADMIN take forbidden
        const raceApproved = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
        );
        createdPermintaanIds.push(raceApproved.permintaanId);

        const adminTake = await request(
          base,
          'POST',
          `/tugas/${raceApproved.tugasId}/take`,
          { token: adminToken },
        );
        eq('[6] ADMIN take -> 403', 403, adminTake.status);

        console.log(`\n=== ${pass}/${total} passed ===`);
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        if (stokRestore) {
          await prisma.barang
            .update({
              where: { id: stokRestore.barangId },
              data: { stok: stokRestore.stok },
            })
            .catch(() => {});
        }

        for (const id of createdPermintaanIds) {
          await prisma.permintaan.delete({ where: { id } }).catch(() => {});
        }
        if (secondPetugasId) {
          await prisma.user.delete({ where: { id: secondPetugasId } }).catch(() => {});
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
