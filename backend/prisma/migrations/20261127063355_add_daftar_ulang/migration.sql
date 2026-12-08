-- CreateEnum
CREATE TYPE "StatusDaftarUlang" AS ENUM ('BELUM_DAFTAR_ULANG', 'MENUNGGU_VERIFIKASI', 'TERKONFIRMASI', 'MENGUNDURKAN_DIRI');

-- AlterTable
ALTER TABLE "pendaftaran" ADD COLUMN     "bukti_daftar_ulang_path" VARCHAR(255),
ADD COLUMN     "catatan_daftar_ulang" TEXT,
ADD COLUMN     "status_daftar_ulang" "StatusDaftarUlang" NOT NULL DEFAULT 'BELUM_DAFTAR_ULANG',
ADD COLUMN     "tanggal_daftar_ulang" TIMESTAMP(3);
