/**
 * Smoke test Step 3.3.3 -- stokPenyesuaianSchema + penyesuaianStok().
 * Run: node test/smoke-stok-penyesuaian.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { stokPenyesuaianSchema } from '../src/validators/stok.schema.js';
import { penyesuaianStok } from '../src/services/stok.service.js';
import { createBarang } from '../src/services/barang.service.js';
import { AppError } from '../src/utils/app-error.js';

const PADW = 58;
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

async function main() {
  console.log('[smoke] Step 3.3.3 -- stokPenyesuaianSchema + penyesuaianStok\n');

  const suffix = Date.now();
  const kodeTest = `ATK-ADJ-${suffix}`;
  /** @type {string | null} */
  let barangId = null;

  try {
    const admin = await prisma.user.findUnique({ where: { email: 'admin@gatk.dev' } });
    assert('seed admin exists', admin !== null);
    if (!admin) {
      console.log(`\n[result] ${pass}/${total} passed`);
      process.exit(1);
    }
    const adminId = admin.id;

    const barang = await createBarang({
      kodeBarang: kodeTest,
      namaBarang: 'Barang Penyesuaian Smoke',
      satuan: 'pcs',
      stok: 10,
      stokMinimum: 2,
    });
    barangId = barang.id;

    // [1] schema happy path tambah
    const payloadTambah = stokPenyesuaianSchema.parse({
      barangId,
      perubahan: 3,
      keterangan: '  Koreksi stok fisik lebih  ',
    });
    assert('schema tambah perubahan=3', payloadTambah.perubahan === 3);
    assert('schema trims keterangan', payloadTambah.keterangan === 'Koreksi stok fisik lebih');

    // [2] schema happy path kurang
    const payloadKurang = stokPenyesuaianSchema.parse({
      barangId,
      perubahan: -2,
      keterangan: 'Koreksi selisih opname',
    });
    assert('schema kurang perubahan=-2', payloadKurang.perubahan === -2);

    // [3] schema rejects perubahan=0
    let zeroRejected = false;
    try {
      stokPenyesuaianSchema.parse({
        barangId,
        perubahan: 0,
        keterangan: 'Nol',
      });
    } catch {
      zeroRejected = true;
    }
    assert('schema rejects perubahan=0', zeroRejected);

    // [4] schema rejects empty keterangan
    let emptyKeteranganRejected = false;
    try {
      stokPenyesuaianSchema.parse({
        barangId,
        perubahan: 1,
        keterangan: '   ',
      });
    } catch {
      emptyKeteranganRejected = true;
    }
    assert('schema rejects keterangan kosong', emptyKeteranganRejected);

    // [5] service tambah stok
    const tambahResult = await penyesuaianStok(adminId, payloadTambah);
    assert('penyesuaian tambah barang.stok=13 (10+3)', tambahResult.barang.stok === 13);
    assert('penyesuaian tambah logStok.jenis=PENYESUAIAN', tambahResult.logStok.jenis === 'PENYESUAIAN');
    assert('penyesuaian tambah logStok.perubahan=+3', tambahResult.logStok.perubahan === 3);
    assert('penyesuaian tambah referensiId=null', tambahResult.logStok.referensiId === null);
    assert(
      'penyesuaian tambah keterangan persisted',
      tambahResult.logStok.keterangan === 'Koreksi stok fisik lebih',
    );

    // [6] service kurang stok
    const kurangResult = await penyesuaianStok(adminId, payloadKurang);
    assert('penyesuaian kurang barang.stok=11 (13-2)', kurangResult.barang.stok === 11);
    assert('penyesuaian kurang logStok.perubahan=-2', kurangResult.logStok.perubahan === -2);

    const barangDb = await prisma.barang.findUnique({ where: { id: barangId } });
    assert('DB barang.stok persisted 11', barangDb?.stok === 11);

    const logCount = await prisma.logStok.count({ where: { barangId } });
    assert('DB has 2 log_stok rows', logCount === 2);

    // [7] service INSUFFICIENT_STOCK
    let insufficientThrown = false;
    try {
      await penyesuaianStok(adminId, {
        barangId,
        perubahan: -999,
        keterangan: 'Kurang berlebihan',
      });
    } catch (err) {
      insufficientThrown =
        err instanceof AppError && err.code === 'INSUFFICIENT_STOCK' && err.status === 409;
    }
    assert('penyesuaian stok negatif -> INSUFFICIENT_STOCK 409', insufficientThrown);

    const barangAfterFail = await prisma.barang.findUnique({ where: { id: barangId } });
    assert('stok unchanged after failed penyesuaian', barangAfterFail?.stok === 11);

    // [8] service BARANG_NOT_FOUND
    let notFoundThrown = false;
    try {
      await penyesuaianStok(adminId, {
        barangId: 'clxxxxxxxxxxxxxxxxxxxxxxxxx',
        perubahan: 1,
        keterangan: 'Test',
      });
    } catch (err) {
      notFoundThrown = err instanceof AppError && err.code === 'BARANG_NOT_FOUND' && err.status === 404;
    }
    assert('penyesuaian unknown barangId -> BARANG_NOT_FOUND 404', notFoundThrown);

    console.log(`\n[result] ${pass}/${total} passed`);
  } finally {
    if (barangId) {
      await prisma.logStok.deleteMany({ where: { barangId } });
      await prisma.barang.deleteMany({ where: { id: barangId } });
    }
    await prisma.$disconnect();
  }

  process.exit(pass === total ? 0 : 1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
