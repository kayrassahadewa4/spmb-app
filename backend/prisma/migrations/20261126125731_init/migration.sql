-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'PENDAFTAR');

-- CreateEnum
CREATE TYPE "JenisKelamin" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

-- CreateEnum
CREATE TYPE "StatusPendaftaran" AS ENUM ('DRAFT', 'MENUNGGU_VERIFIKASI', 'PERLU_REVISI', 'TERVERIFIKASI', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusKelulusan" AS ENUM ('PROSES_SELEKSI', 'LULUS', 'CADANGAN', 'TIDAK_LULUS');

-- CreateEnum
CREATE TYPE "StatusValidasiBerkas" AS ENUM ('MENUNGGU', 'VALID', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusBayar" AS ENUM ('BELUM_BAYAR', 'MENUNGGU_KONFIRMASI', 'LUNAS', 'DITOLAK');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'PENDAFTAR',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pendaftar" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "nik" VARCHAR(16) NOT NULL,
    "nisn" VARCHAR(10) NOT NULL,
    "nama_lengkap" VARCHAR(150) NOT NULL,
    "jenis_kelamin" "JenisKelamin" NOT NULL,
    "tempat_lahir" VARCHAR(100) NOT NULL,
    "tanggal_lahir" DATE NOT NULL,
    "agama" VARCHAR(30) NOT NULL,
    "no_hp" VARCHAR(20) NOT NULL,
    "alamat" TEXT NOT NULL,
    "asal_sekolah" VARCHAR(150) NOT NULL,
    "jurusan_sekolah" VARCHAR(100) NOT NULL,
    "tahun_lulus" INTEGER NOT NULL,
    "nama_ayah" VARCHAR(150) NOT NULL,
    "nama_ibu" VARCHAR(150) NOT NULL,
    "pekerjaan_ortu" VARCHAR(120) NOT NULL,

    CONSTRAINT "pendaftar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jalur_seleksi" (
    "id" SERIAL NOT NULL,
    "kode_jalur" VARCHAR(30) NOT NULL,
    "nama_jalur" VARCHAR(120) NOT NULL,
    "tahun_akademik" VARCHAR(20) NOT NULL,
    "biaya_pendaftaran" DECIMAL(12,2) NOT NULL,
    "tanggal_buka" TIMESTAMP(3) NOT NULL,
    "tanggal_tutup" TIMESTAMP(3) NOT NULL,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "jalur_seleksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_studi" (
    "id" SERIAL NOT NULL,
    "kode_prodi" VARCHAR(30) NOT NULL,
    "nama_prodi" VARCHAR(150) NOT NULL,
    "jenjang" VARCHAR(20) NOT NULL,
    "fakultas" VARCHAR(120) NOT NULL,
    "kuota" INTEGER NOT NULL,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "program_studi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pendaftaran" (
    "id" SERIAL NOT NULL,
    "no_pendaftaran" VARCHAR(40) NOT NULL,
    "pendaftar_id" INTEGER NOT NULL,
    "jalur_id" INTEGER NOT NULL,
    "prodi_id" INTEGER NOT NULL,
    "verifikator_id" INTEGER,
    "status_pendaftaran" "StatusPendaftaran" NOT NULL DEFAULT 'DRAFT',
    "status_kelulusan" "StatusKelulusan" NOT NULL DEFAULT 'PROSES_SELEKSI',
    "catatan_verifikator" TEXT,
    "tanggal_daftar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pendaftaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "berkas_pendaftar" (
    "id" SERIAL NOT NULL,
    "pendaftaran_id" INTEGER NOT NULL,
    "jenis_berkas" VARCHAR(60) NOT NULL,
    "file_path" VARCHAR(255) NOT NULL,
    "status_validasi" "StatusValidasiBerkas" NOT NULL DEFAULT 'MENUNGGU',
    "keterangan_tolak" TEXT,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "berkas_pendaftar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembayaran" (
    "id" SERIAL NOT NULL,
    "pendaftaran_id" INTEGER NOT NULL,
    "kode_invoice" VARCHAR(50) NOT NULL,
    "jumlah_bayar" DECIMAL(12,2) NOT NULL,
    "metode_pembayaran" VARCHAR(60) NOT NULL,
    "bukti_bayar_path" VARCHAR(255),
    "status_bayar" "StatusBayar" NOT NULL DEFAULT 'BELUM_BAYAR',
    "waktu_bayar" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nilai_seleksi" (
    "id" SERIAL NOT NULL,
    "pendaftaran_id" INTEGER NOT NULL,
    "nilai_rapor" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "nilai_ujian_cbt" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "nilai_wawancara" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "nilai_akhir" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "catatan_penguji" TEXT,

    CONSTRAINT "nilai_seleksi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftar_user_id_key" ON "pendaftar"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftar_nik_key" ON "pendaftar"("nik");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftar_nisn_key" ON "pendaftar"("nisn");

-- CreateIndex
CREATE UNIQUE INDEX "jalur_seleksi_kode_jalur_key" ON "jalur_seleksi"("kode_jalur");

-- CreateIndex
CREATE UNIQUE INDEX "program_studi_kode_prodi_key" ON "program_studi"("kode_prodi");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftaran_no_pendaftaran_key" ON "pendaftaran"("no_pendaftaran");

-- CreateIndex
CREATE INDEX "pendaftaran_pendaftar_id_idx" ON "pendaftaran"("pendaftar_id");

-- CreateIndex
CREATE INDEX "pendaftaran_jalur_id_idx" ON "pendaftaran"("jalur_id");

-- CreateIndex
CREATE INDEX "pendaftaran_prodi_id_idx" ON "pendaftaran"("prodi_id");

-- CreateIndex
CREATE UNIQUE INDEX "berkas_pendaftar_pendaftaran_id_jenis_berkas_key" ON "berkas_pendaftar"("pendaftaran_id", "jenis_berkas");

-- CreateIndex
CREATE UNIQUE INDEX "pembayaran_kode_invoice_key" ON "pembayaran"("kode_invoice");

-- CreateIndex
CREATE INDEX "pembayaran_pendaftaran_id_idx" ON "pembayaran"("pendaftaran_id");

-- CreateIndex
CREATE UNIQUE INDEX "nilai_seleksi_pendaftaran_id_key" ON "nilai_seleksi"("pendaftaran_id");

-- AddForeignKey
ALTER TABLE "pendaftar" ADD CONSTRAINT "pendaftar_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_pendaftar_id_fkey" FOREIGN KEY ("pendaftar_id") REFERENCES "pendaftar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_jalur_id_fkey" FOREIGN KEY ("jalur_id") REFERENCES "jalur_seleksi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "program_studi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_verifikator_id_fkey" FOREIGN KEY ("verifikator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "berkas_pendaftar" ADD CONSTRAINT "berkas_pendaftar_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_seleksi" ADD CONSTRAINT "nilai_seleksi_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;
