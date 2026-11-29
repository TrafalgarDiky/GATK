/*
  Warnings:

  - A unique constraint covering the columns `[kode_restock]` on the table `stok_masuk` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "stok_masuk" ADD COLUMN     "kode_restock" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "stok_masuk_kode_restock_key" ON "stok_masuk"("kode_restock");
