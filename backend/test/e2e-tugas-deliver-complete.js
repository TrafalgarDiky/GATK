/**
 * test/e2e-tugas-deliver-complete.js
 *
 * E2E Step 5.3 -- POST /tugas/:id/start-deliver & /complete via HTTP.
 * Verifikasi permintaan -> SELESAI dan stok TIDAK berubah saat complete.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-tugas-deliver-complete.js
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

async function approvePermintaan(base, staffToken, adminToken, barangId, jumlah) {
  const createRes = await request(base, 'POST', '/permintaan', {
    token: staffToken,
    body: { items: [{ barangId, jumlahDiminta: jumlah }] },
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

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        total++;
        if (petugasToken && barang) {
          ok('[setup] tokens + seed ready');
          pass++;
        } else {
          fail('[setup] tokens + seed ready', '(missing)');
        }

        if (!petugasToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        const jumlah = 2;
        const stokBeforeApprove = barang.stok;

        const approved = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
          jumlah,
        );
        createdPermintaanIds.push(approved.permintaanId);

        const barangAfterApprove = await prisma.barang.findUnique({
          where: { id: barang.id },
        });
        const stokAfterApprove = barangAfterApprove?.stok ?? null;

        await request(base, 'POST', `/tugas/${approved.tugasId}/take`, {
          token: petugasToken,
        });

        // [1] start-deliver
        const startRes = await request(
          base,
          'POST',
          `/tugas/${approved.tugasId}/start-deliver`,
          { token: petugasToken },
        );
        eq('[1] start-deliver -> 200', 200, startRes.status);
        eq('[1b] status SEDANG_DIANTAR', 'SEDANG_DIANTAR', startRes.body.data?.statusTugas);

        // [2] complete
        const completeRes = await request(
          base,
          'POST',
          `/tugas/${approved.tugasId}/complete`,
          { token: petugasToken },
        );
        eq('[2] complete -> 200', 200, completeRes.status);
        eq('[2b] tugas SELESAI', 'SELESAI', completeRes.body.data?.statusTugas);
        eq(
          '[2c] permintaan SELESAI',
          'SELESAI',
          completeRes.body.data?.permintaan?.statusAdmin,
        );

        const barangAfterComplete = await prisma.barang.findUnique({
          where: { id: barang.id },
        });
        eq('[2d] stok unchanged after complete', stokAfterApprove, barangAfterComplete?.stok);
        eq(
          '[2e] stok was reduced only at approve',
          stokBeforeApprove - jumlah,
          stokAfterApprove,
        );

        stokRestore = { barangId: barang.id, stok: stokBeforeApprove };

        // [3] complete again -> 422
        const completeAgain = await request(
          base,
          'POST',
          `/tugas/${approved.tugasId}/complete`,
          { token: petugasToken },
        );
        eq('[3] complete again -> 422', 422, completeAgain.status);

        // [4] start-deliver from DIAMBIL only — new tugas left at DIAMBIL
        const other = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
          1,
        );
        createdPermintaanIds.push(other.permintaanId);

        await request(base, 'POST', `/tugas/${other.tugasId}/take`, {
          token: petugasToken,
        });

        const badStart = await request(
          base,
          'POST',
          `/tugas/${other.tugasId}/start-deliver`,
          { token: petugasToken },
        );
        eq('[4] start-deliver from DIAMBIL -> 200', 200, badStart.status);

        await prisma.tugasPetugas.update({
          where: { id: other.tugasId },
          data: { statusTugas: 'DIAMBIL' },
        });

        const completeEarly = await request(
          base,
          'POST',
          `/tugas/${other.tugasId}/complete`,
          { token: petugasToken },
        );
        eq('[5] complete from DIAMBIL -> 422', 422, completeEarly.status);

        // [6] history contains completed tugas
        const histRes = await request(base, 'GET', '/tugas/history', {
          token: petugasToken,
        });
        eq('[6] history after complete -> 200', 200, histRes.status);
        eq(
          '[6b] history includes completed tugas',
          true,
          (histRes.body.data?.items ?? []).some((row) => row.id === approved.tugasId),
        );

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
