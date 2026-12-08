-- AlterEnum
ALTER TYPE "StatusBayar" ADD VALUE 'GAGAL';

-- Rename program_studi -> jurusan & add multimedia + AI keywords metadata
ALTER TABLE "program_studi" RENAME TO "jurusan";
ALTER TABLE "jurusan"
  ADD COLUMN "deskripsi" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "foto_url" VARCHAR(255),
  ADD COLUMN "video_url" VARCHAR(255),
  ADD COLUMN "kata_kunci_minat" TEXT NOT NULL DEFAULT '';

-- CreateTable Persyaratan (dynamic document requirements)
CREATE TABLE "persyaratan" (
    "id" SERIAL NOT NULL,
    "kode" VARCHAR(60) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "wajib" BOOLEAN NOT NULL DEFAULT true,
    "format_diizinkan" VARCHAR(120) NOT NULL DEFAULT 'pdf,jpg,jpeg,png,webp',
    "ukuran_maksimal_kb" INTEGER NOT NULL DEFAULT 5120,
    "urutan" INTEGER NOT NULL DEFAULT 1,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "persyaratan_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "persyaratan_kode_key" ON "persyaratan"("kode");

-- CreateTable DetailPendaftaran (supports max 2 non-duplicate major choices)
CREATE TABLE "detail_pendaftaran" (
    "id" SERIAL NOT NULL,
    "pendaftaran_id" INTEGER NOT NULL,
    "prodi_id" INTEGER NOT NULL,
    "pilihan_ke" INTEGER NOT NULL,

    CONSTRAINT "detail_pendaftaran_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "detail_pendaftaran_pendaftaran_id_prodi_id_key" ON "detail_pendaftaran"("pendaftaran_id", "prodi_id");
CREATE UNIQUE INDEX "detail_pendaftaran_pendaftaran_id_pilihan_ke_key" ON "detail_pendaftaran"("pendaftaran_id", "pilihan_ke");
CREATE INDEX "detail_pendaftaran_pendaftaran_id_idx" ON "detail_pendaftaran"("pendaftaran_id");
CREATE INDEX "detail_pendaftaran_prodi_id_idx" ON "detail_pendaftaran"("prodi_id");

ALTER TABLE "detail_pendaftaran"
  ADD CONSTRAINT "detail_pendaftaran_pendaftaran_id_fkey"
  FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "detail_pendaftaran"
  ADD CONSTRAINT "detail_pendaftaran_prodi_id_fkey"
  FOREIGN KEY ("prodi_id") REFERENCES "jurusan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill pilihan_ke = 1 for existing registrations
INSERT INTO "detail_pendaftaran" ("pendaftaran_id", "prodi_id", "pilihan_ke")
SELECT "id", "prodi_id", 1 FROM "pendaftaran"
ON CONFLICT DO NOTHING;

-- AlterTable BerkasPendaftar to link Persyaratan
ALTER TABLE "berkas_pendaftar" ADD COLUMN "persyaratan_id" INTEGER;
CREATE INDEX "berkas_pendaftar_persyaratan_id_idx" ON "berkas_pendaftar"("persyaratan_id");
ALTER TABLE "berkas_pendaftar"
  ADD CONSTRAINT "berkas_pendaftar_persyaratan_id_fkey"
  FOREIGN KEY ("persyaratan_id") REFERENCES "persyaratan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable Pembayaran to add 10-minute e-payment expiry
ALTER TABLE "pembayaran" ADD COLUMN "expired_at" TIMESTAMP(3);
