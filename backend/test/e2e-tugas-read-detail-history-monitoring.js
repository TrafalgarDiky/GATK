/**
 * test/e2e-tugas-read-detail-history-monitoring.js
 *
 * E2E Step 5.1b -- GET /tugas/history, /:id, /monitoring via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-tugas-read-detail-history-monitoring.js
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

  return {
    permintaanId,
    tugasId: tugas?.id,
    kode: createRes.body.data?.kodePermintaan,
  };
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
        const secondPetugasEmail = `e2e-petugas2-${Date.now()}@gatk.dev`;
        const secondPetugas = await prisma.user.create({
          data: {
            nama: 'Petugas Lain',
            email: secondPetugasEmail,
            divisi: 'GA',
            role: 'PETUGAS',
            statusAkun: 'AKTIF',
            mustChangePassword: false,
            passwordHash: adminUser.passwordHash,
          },
        });
        secondPetugasId = secondPetugas.id;

        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        total++;
        if (petugasToken && adminToken && petugasUser && barang) {
          ok('[setup] tokens + seed ready');
          pass++;
        } else {
          fail('[setup] tokens + seed ready', '(missing)');
        }

        if (!petugasToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        stokRestore = { barangId: barang.id, stok: barang.stok };

        const available = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
        );
        createdPermintaanIds.push(available.permintaanId);

        const taken = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
        );
        createdPermintaanIds.push(taken.permintaanId);

        await prisma.tugasPetugas.update({
          where: { id: taken.tugasId },
          data: {
            petugasId: secondPetugas.id,
            statusTugas: 'DIAMBIL',
          },
        });

        const done = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
        );
        createdPermintaanIds.push(done.permintaanId);

        await prisma.tugasPetugas.update({
          where: { id: done.tugasId },
          data: {
            petugasId: petugasUser.id,
            statusTugas: 'SELESAI',
          },
        });
        await prisma.permintaan.update({
          where: { id: done.permintaanId },
          data: { statusAdmin: 'SELESAI' },
        });

        // [1] detail available -> 200 + items
        const detailAvail = await request(base, 'GET', `/tugas/${available.tugasId}`, {
          token: petugasToken,
        });
        eq('[1] PETUGAS detail available -> 200', 200, detailAvail.status);
        eq('[1b] detail has items array', true, Array.isArray(detailAvail.body.data?.permintaan?.items));
        eq('[1c] items length >= 1', true, (detailAvail.body.data?.permintaan?.items?.length ?? 0) >= 1);

        // [2] detail taken by other petugas -> 404
        const otherRes = await request(base, 'GET', `/tugas/${taken.tugasId}`, {
          token: petugasToken,
        });
        eq('[2] PETUGAS detail other petugas -> 404', 404, otherRes.status);
        eq(
          '[2b] TUGAS_NOT_FOUND',
          'TUGAS_NOT_FOUND',
          otherRes.body.error?.code,
        );

        // [3] ADMIN detail any -> 200
        const adminDetail = await request(base, 'GET', `/tugas/${taken.tugasId}`, {
          token: adminToken,
        });
        eq('[3] ADMIN detail any -> 200', 200, adminDetail.status);

        // [4] history -> contains SELESAI
        const histRes = await request(base, 'GET', '/tugas/history', {
          token: petugasToken,
        });
        eq('[4] GET /tugas/history -> 200', 200, histRes.status);
        total++;
        const histItems = histRes.body.data?.items ?? [];
        if (
          histItems.length >= 1 &&
          histItems.every((row) => row.statusTugas === 'SELESAI')
        ) {
          ok('[4b] history SELESAI only');
          pass++;
        } else {
          fail('[4b] history SELESAI only');
        }
        eq(
          '[4c] history contains done tugas',
          true,
          histItems.some((row) => row.id === done.tugasId),
        );

        // [5] monitoring + search
        const monRes = await request(base, 'GET', '/tugas/monitoring', {
          token: adminToken,
        });
        eq('[5] ADMIN monitoring -> 200', 200, monRes.status);
        eq('[5b] meta.total >= 3', true, (monRes.body.data?.meta?.total ?? 0) >= 3);

        const searchRes = await request(
          base,
          'GET',
          `/tugas/monitoring?search=${encodeURIComponent(done.kode)}`,
          { token: adminToken },
        );
        eq('[5c] monitoring search kode -> 200', 200, searchRes.status);
        eq('[5d] search finds tugas', 1, searchRes.body.data?.items?.length);

        const statusRes = await request(base, 'GET', '/tugas/monitoring?status=MENUNGGU', {
          token: adminToken,
        });
        eq('[6] monitoring filter MENUNGGU -> 200', 200, statusRes.status);
        total++;
        const waiting = statusRes.body.data?.items ?? [];
        if (
          waiting.length >= 1 &&
          waiting.every((row) => row.statusTugas === 'MENUNGGU')
        ) {
          ok('[6b] filter MENUNGGU only');
          pass++;
        } else {
          fail('[6b] filter MENUNGGU only');
        }

        // [7] PETUGAS monitoring forbidden
        const petugasMon = await request(base, 'GET', '/tugas/monitoring', {
          token: petugasToken,
        });
        eq('[7] PETUGAS monitoring -> 403', 403, petugasMon.status);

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
