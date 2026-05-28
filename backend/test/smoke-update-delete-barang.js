/**
 * Smoke test Step 3.1.3a -- updateBarangSchema + updateBarang + deleteBarang.
 * Run: node test/smoke-update-delete-barang.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createBarangSchema, updateBarangSchema } from '../src/validators/barang.schema.js';
import { createBarang, updateBarang, deleteBarang } from '../src/services/barang.service.js';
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
  console.log('[smoke] Step 3.1.3a -- updateBarang + deleteBarang\n');

  const suffix = Date.now();
  const kodeBase = `ATK-UD-${suffix}`;
  const createdKodes = [kodeBase];
  let permintaanId = null;

  try {
    const created = await createBarang(
      createBarangSchema.parse({
        kodeBarang: kodeBase,
        namaBarang: 'Barang Update Delete',
        satuan: 'pcs',
        stok: 10,
        stokMinimum: 2,
      }),
    );

    // --- Update: happy path nama ---
    const updatedNama = await updateBarang(created.id, { namaBarang: 'Barang Nama Baru' });
    assert('happy path update namaBarang', updatedNama.namaBarang === 'Barang Nama Baru');

    // --- Update: stokMinimum ---
    const updatedMin = await updateBarang(created.id, { stokMinimum: 5 });
    assert('stokMinimum update persisted', updatedMin.stokMinimum === 5);

    // --- Update: stok cannot be updated (stripped by schema) ---
    const parsedWithStok = updateBarangSchema.parse({
      namaBarang: 'Barang Stok Immutable',
      stok: 999,
    });
    assert('schema strips stok field', parsedWithStok.stok === undefined);
    const afterStokAttempt = await updateBarang(created.id, parsedWithStok);
    assert('stok unchanged after PATCH attempt', afterStokAttempt.stok === 10);
    assert('nama updated when stok ignored', afterStokAttempt.namaBarang === 'Barang Stok Immutable');

    // --- Update: kodeBarang cannot be updated ---
    const parsedWithKode = updateBarangSchema.parse({
      kodeBarang: 'KODE-BARU',
      satuan: 'box',
    });
    assert('schema strips kodeBarang field', parsedWithKode.kodeBarang === undefined);
    const afterKodeAttempt = await updateBarang(created.id, parsedWithKode);
    assert('kodeBarang unchanged', afterKodeAttempt.kodeBarang === kodeBase);
    assert('satuan updated', afterKodeAttempt.satuan === 'box');

    // --- Update: empty patch rejected ---
    let emptyPatchRejected = false;
    try {
      updateBarangSchema.parse({});
    } catch {
      emptyPatchRejected = true;
    }
    assert('empty patch rejected by schema', emptyPatchRejected);

    // --- Update: barang not found ---
    await expectAppError(
      'update missing barang -> BARANG_NOT_FOUND',
      () => updateBarang('clxxxxxxxxxxxxxxxxxxxxxxxxx', { namaBarang: 'Tidak Ada' }),
      'BARANG_NOT_FOUND',
    );

    // --- Delete: unused barang success ---
    const kodeDelete = `ATK-DEL-${suffix}`;
    createdKodes.push(kodeDelete);
    const toDelete = await createBarang(
      createBarangSchema.parse({
        kodeBarang: kodeDelete,
        namaBarang: 'Barang Untuk Delete',
        satuan: 'pcs',
      }),
    );
    await deleteBarang(toDelete.id);
    const gone = await prisma.barang.findUnique({ where: { id: toDelete.id } });
    assert('delete unused barang success', gone === null);
    createdKodes.pop();

    // --- Delete: missing barang -> 404 ---
    await expectAppError(
      'delete missing barang -> BARANG_NOT_FOUND',
      () => deleteBarang('clxxxxxxxxxxxxxxxxxxxxxxxxx'),
      'BARANG_NOT_FOUND',
    );

    // --- Delete: referenced barang -> BARANG_IN_USE ---
    const kodeRef = `ATK-REF-${suffix}`;
    createdKodes.push(kodeRef);
    const referenced = await createBarang(
      createBarangSchema.parse({
        kodeBarang: kodeRef,
        namaBarang: 'Barang Direferensi',
        satuan: 'pcs',
      }),
    );

    const staff = await prisma.user.findUnique({ where: { email: 'staff@gatk.dev' } });
    const permintaan = await prisma.permintaan.create({
      data: {
        kodePermintaan: `PR-SMOKE-${suffix}`,
        pemintaId: staff.id,
      },
    });
    permintaanId = permintaan.id;

    await prisma.permintaanItem.create({
      data: {
        permintaanId: permintaan.id,
        barangId: referenced.id,
        jumlahDiminta: 1,
      },
    });

    await expectAppError(
      'delete referenced barang -> BARANG_IN_USE',
      () => deleteBarang(referenced.id),
      'BARANG_IN_USE',
    );

    console.log(`\n[result] ${pass}/${total} passed`);
  } finally {
    if (permintaanId) {
      await prisma.permintaan.delete({ where: { id: permintaanId } });
    }
    await prisma.barang.deleteMany({ where: { kodeBarang: { in: createdKodes } } });
    await prisma.$disconnect();
  }

  process.exit(pass === total ? 0 : 1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
