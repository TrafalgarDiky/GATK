/**
 * Smoke test Step 3.3.1 -- stokMasukSchema + restockBarang().
 * Run: node test/smoke-stok-masuk.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { stokMasukSchema } from '../src/validators/stok.schema.js';
import { restockBarang } from '../src/services/stok.service.js';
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
  console.log('[smoke] Step 3.3.1 -- stokMasukSchema + restockBarang\n');

  const suffix = Date.now();
  const kodeTest = `ATK-RST-${suffix}`;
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
      namaBarang: 'Barang Restock Smoke',
      satuan: 'pcs',
      stok: 10,
      stokMinimum: 2,
    });
    barangId = barang.id;

    // [1] schema happy path
    const tanggal = new Date('2026-05-20T08:00:00.000Z');
    const payload = stokMasukSchema.parse({
      barangId,
      jumlahMasuk: 5,
      sumber: '  Pembelian Q2 2026  ',
      tanggal: tanggal.toISOString(),
    });
    assert('schema happy path barangId', payload.barangId === barangId);
    assert('schema happy path jumlahMasuk=5', payload.jumlahMasuk === 5);
    assert('schema trims sumber', payload.sumber === 'Pembelian Q2 2026');
    assert('schema coerces tanggal to Date', payload.tanggal instanceof Date);

    // [2] schema rejects jumlahMasuk <= 0
    let zeroRejected = false;
    try {
      stokMasukSchema.parse({
        barangId,
        jumlahMasuk: 0,
        sumber: 'Test',
        tanggal: tanggal.toISOString(),
      });
    } catch {
      zeroRejected = true;
    }
    assert('schema rejects jumlahMasuk=0', zeroRejected);

    let negativeRejected = false;
    try {
      stokMasukSchema.parse({
        barangId,
        jumlahMasuk: -3,
        sumber: 'Test',
        tanggal: tanggal.toISOString(),
      });
    } catch {
      negativeRejected = true;
    }
    assert('schema rejects jumlahMasuk negatif', negativeRejected);

    // [3] schema rejects empty sumber
    let emptySumberRejected = false;
    try {
      stokMasukSchema.parse({
        barangId,
        jumlahMasuk: 1,
        sumber: '   ',
        tanggal: tanggal.toISOString(),
      });
    } catch {
      emptySumberRejected = true;
    }
    assert('schema rejects sumber kosong', emptySumberRejected);

    // [4] service happy path
    const result = await restockBarang(adminId, payload);
    assert('restock returns stokMasuk.id', typeof result.stokMasuk.id === 'string');
    assert('restock stokMasuk.jumlahMasuk=5', result.stokMasuk.jumlahMasuk === 5);
    assert('restock stokMasuk.adminId=admin', result.stokMasuk.adminId === adminId);
    assert('restock barang.stok=15 (10+5)', result.barang.stok === 15);
    assert('restock logStok.jenis=RESTOCK', result.logStok.jenis === 'RESTOCK');
    assert('restock logStok.perubahan=+5', result.logStok.perubahan === 5);
    assert(
      'restock logStok.referensiId=stokMasuk.id',
      result.logStok.referensiId === result.stokMasuk.id,
    );

    const barangDb = await prisma.barang.findUnique({ where: { id: barangId } });
    assert('DB barang.stok persisted 15', barangDb?.stok === 15);

    const stokMasukDb = await prisma.stokMasuk.findUnique({
      where: { id: result.stokMasuk.id },
    });
    assert('DB stok_masuk row exists', stokMasukDb !== null);

    const logStokDb = await prisma.logStok.findUnique({ where: { id: result.logStok.id } });
    assert('DB log_stok row exists', logStokDb !== null);

    // [5] service BARANG_NOT_FOUND
    let notFoundThrown = false;
    try {
      await restockBarang(adminId, {
        barangId: 'clxxxxxxxxxxxxxxxxxxxxxxxxx',
        jumlahMasuk: 1,
        sumber: 'Test',
        tanggal,
      });
    } catch (err) {
      notFoundThrown = err instanceof AppError && err.code === 'BARANG_NOT_FOUND' && err.status === 404;
    }
    assert('restock unknown barangId -> BARANG_NOT_FOUND 404', notFoundThrown);

    console.log(`\n[result] ${pass}/${total} passed`);
  } finally {
    if (barangId) {
      await prisma.logStok.deleteMany({ where: { barangId } });
      await prisma.stokMasuk.deleteMany({ where: { barangId } });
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
