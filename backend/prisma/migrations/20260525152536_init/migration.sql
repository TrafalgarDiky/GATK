-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STAFF', 'ADMIN', 'PETUGAS');

-- CreateEnum
CREATE TYPE "StatusAkun" AS ENUM ('BELUM_VERIFIKASI', 'AKTIF', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusAdmin" AS ENUM ('MENUNGGU_ADMIN', 'DISETUJUI_ADMIN', 'DITOLAK_ADMIN', 'SELESAI');

-- CreateEnum
CREATE TYPE "StatusTugas" AS ENUM ('MENUNGGU', 'DIAMBIL', 'SEDANG_DIANTAR', 'SELESAI');

-- CreateEnum
CREATE TYPE "JenisLogStok" AS ENUM ('PERMINTAAN_DISETUJUI', 'RESTOCK', 'PENYESUAIAN');

-- CreateTable
CREATE TABLE "users" (
    "id_user" TEXT NOT NULL,
    "nama_user" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "divisi" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "status_akun" "StatusAkun" NOT NULL DEFAULT 'BELUM_VERIFIKASI',
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "reset_password_token" TEXT,
    "reset_password_expires" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id_user")
);

-- CreateTable
CREATE TABLE "barang" (
    "id_barang" TEXT NOT NULL,
    "kode_barang" TEXT NOT NULL,
    "nama_barang" TEXT NOT NULL,
    "deskripsi" TEXT,
    "satuan" TEXT NOT NULL,
    "stok" INTEGER NOT NULL DEFAULT 0,
    "stok_minimum" INTEGER NOT NULL DEFAULT 0,
    "gambar_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "barang_pkey" PRIMARY KEY ("id_barang")
);

-- CreateTable
CREATE TABLE "permintaan" (
    "id_permintaan" TEXT NOT NULL,
    "kode_permintaan" TEXT NOT NULL,
    "peminta_id" TEXT NOT NULL,
    "status_admin" "StatusAdmin" NOT NULL DEFAULT 'MENUNGGU_ADMIN',
    "approved_by" TEXT,
    "approved_at" TIMESTAMP(3),
    "catatan_admin" TEXT,
    "assigned_admin_id" TEXT,
    "locked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "permintaan_pkey" PRIMARY KEY ("id_permintaan")
);

-- CreateTable
CREATE TABLE "permintaan_item" (
    "id_permintaan_item" TEXT NOT NULL,
    "permintaan_id" TEXT NOT NULL,
    "barang_id" TEXT NOT NULL,
    "jumlah_diminta" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permintaan_item_pkey" PRIMARY KEY ("id_permintaan_item")
);

-- CreateTable
CREATE TABLE "tugas_petugas" (
    "id_tugas_petugas" TEXT NOT NULL,
    "permintaan_id" TEXT NOT NULL,
    "petugas_id" TEXT,
    "lokasi_tujuan" TEXT NOT NULL,
    "status_tugas" "StatusTugas" NOT NULL DEFAULT 'MENUNGGU',
    "dibuat_otomatis" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tugas_petugas_pkey" PRIMARY KEY ("id_tugas_petugas")
);

-- CreateTable
CREATE TABLE "stok_masuk" (
    "id_stok_masuk" TEXT NOT NULL,
    "barang_id" TEXT NOT NULL,
    "jumlah_masuk" INTEGER NOT NULL,
    "sumber" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "admin_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stok_masuk_pkey" PRIMARY KEY ("id_stok_masuk")
);

-- CreateTable
CREATE TABLE "log_stok" (
    "id_log_stok" TEXT NOT NULL,
    "barang_id" TEXT NOT NULL,
    "perubahan" INTEGER NOT NULL,
    "jenis" "JenisLogStok" NOT NULL,
    "referensi_id" TEXT,
    "keterangan" TEXT,
    "admin_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_stok_pkey" PRIMARY KEY ("id_log_stok")
);

-- CreateTable
CREATE TABLE "device_tokens" (
    "id_device_token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id_device_token")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "barang_kode_barang_key" ON "barang"("kode_barang");

-- CreateIndex
CREATE UNIQUE INDEX "permintaan_kode_permintaan_key" ON "permintaan"("kode_permintaan");

-- CreateIndex
CREATE INDEX "permintaan_status_admin_created_at_idx" ON "permintaan"("status_admin", "created_at");

-- CreateIndex
CREATE INDEX "permintaan_peminta_id_created_at_idx" ON "permintaan"("peminta_id", "created_at");

-- CreateIndex
CREATE INDEX "permintaan_item_permintaan_id_idx" ON "permintaan_item"("permintaan_id");

-- CreateIndex
CREATE UNIQUE INDEX "tugas_petugas_permintaan_id_key" ON "tugas_petugas"("permintaan_id");

-- CreateIndex
CREATE INDEX "tugas_petugas_status_tugas_created_at_idx" ON "tugas_petugas"("status_tugas", "created_at");

-- CreateIndex
CREATE INDEX "tugas_petugas_petugas_id_status_tugas_idx" ON "tugas_petugas"("petugas_id", "status_tugas");

-- CreateIndex
CREATE INDEX "stok_masuk_barang_id_tanggal_idx" ON "stok_masuk"("barang_id", "tanggal");

-- CreateIndex
CREATE INDEX "stok_masuk_tanggal_idx" ON "stok_masuk"("tanggal");

-- CreateIndex
CREATE INDEX "log_stok_barang_id_created_at_idx" ON "log_stok"("barang_id", "created_at");

-- CreateIndex
CREATE INDEX "log_stok_jenis_created_at_idx" ON "log_stok"("jenis", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "device_tokens_token_key" ON "device_tokens"("token");

-- CreateIndex
CREATE INDEX "device_tokens_user_id_idx" ON "device_tokens"("user_id");

-- AddForeignKey
ALTER TABLE "permintaan" ADD CONSTRAINT "permintaan_peminta_id_fkey" FOREIGN KEY ("peminta_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "permintaan" ADD CONSTRAINT "permintaan_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id_user") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "permintaan" ADD CONSTRAINT "permintaan_assigned_admin_id_fkey" FOREIGN KEY ("assigned_admin_id") REFERENCES "users"("id_user") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "permintaan_item" ADD CONSTRAINT "permintaan_item_permintaan_id_fkey" FOREIGN KEY ("permintaan_id") REFERENCES "permintaan"("id_permintaan") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "permintaan_item" ADD CONSTRAINT "permintaan_item_barang_id_fkey" FOREIGN KEY ("barang_id") REFERENCES "barang"("id_barang") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_petugas" ADD CONSTRAINT "tugas_petugas_permintaan_id_fkey" FOREIGN KEY ("permintaan_id") REFERENCES "permintaan"("id_permintaan") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_petugas" ADD CONSTRAINT "tugas_petugas_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "users"("id_user") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stok_masuk" ADD CONSTRAINT "stok_masuk_barang_id_fkey" FOREIGN KEY ("barang_id") REFERENCES "barang"("id_barang") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stok_masuk" ADD CONSTRAINT "stok_masuk_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_stok" ADD CONSTRAINT "log_stok_barang_id_fkey" FOREIGN KEY ("barang_id") REFERENCES "barang"("id_barang") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_stok" ADD CONSTRAINT "log_stok_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_tokens" ADD CONSTRAINT "device_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id_user") ON DELETE CASCADE ON UPDATE CASCADE;
