import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanData() {
  console.log('🧹 Membersihkan data transaksi...');
  console.log('⚠️  Data user (admin/staff/petugas) akan DIPERTAHANKAN\n');

  await prisma.$transaction(async (tx) => {
    const logStok = await tx.logStok.deleteMany();
    console.log(`✓ LogStok dihapus     : ${logStok.count} record`);

    const stokMasuk = await tx.stokMasuk.deleteMany();
    console.log(`✓ StokMasuk dihapus   : ${stokMasuk.count} record`);

    const tugas = await tx.tugasPetugas.deleteMany();
    console.log(`✓ TugasPetugas dihapus: ${tugas.count} record`);

    const items = await tx.permintaanItem.deleteMany();
    console.log(`✓ PermintaanItem hapus: ${items.count} record`);

    const permintaan = await tx.permintaan.deleteMany();
    console.log(`✓ Permintaan dihapus  : ${permintaan.count} record`);

    const barang = await tx.barang.deleteMany();
    console.log(`✓ Barang dihapus      : ${barang.count} record`);

    const deviceToken = await tx.deviceToken.deleteMany();
    console.log(`✓ DeviceToken dihapus : ${deviceToken.count} record`);
  });

  const users = await prisma.user.count();
  console.log(`\n✅ Selesai! Data user dipertahankan: ${users} akun`);
}

cleanData()
  .catch((e) => {
    console.error('❌ Error:', e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
