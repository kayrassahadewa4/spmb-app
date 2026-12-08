# SPMB SMK Tunas Media — Sistem Penerimaan Murid Baru

Aplikasi web full-stack **SPMB SMK Tunas Media** dibangun menggunakan **NestJS** (backend REST API), **Vue 3 + TypeScript + Vite** (frontend), **PostgreSQL**, dan **Prisma ORM** dengan 2 role terpisah (**Admin** dan **Pendaftar**) sesuai rancangan ERD.

## Struktur Proyek

- `backend/` — NestJS REST API, autentikasi JWT + Role Guard (`ADMIN` & `PENDAFTAR`), upload dokumen Multer (`uploads/`), Swagger Docs (`/api/docs`), dan Prisma ORM (`prisma/schema.prisma`, `prisma/seed.ts`).
- `frontend/` — Vue 3 + Vite + Pinia + Vue Router dengan latar belakang putih bersih (`#FFFFFF`), aksen **Deep Petrol Teal (`#0F4C5C`) & Warm Terracotta (`#C2593F`)**, tabel responsif berbasis `@container`, dialog `<dialog>` native, serta validasi formulir setelah interaksi (`:user-invalid` + ARIA sync).

## Jurusan Tersedia (SMK Tunas Media)
1. **Pengembangan Perangkat Lunak dan Gim** (`PPLG`)
2. **Desain Komunikasi Visual** (`DKV`)
3. **Manajemen Perkantoran dan Layanan Bisnis** (`MPLB`)
4. **Layanan Penunjang Keperawatan dan Caregiving** (`LPKC`)

## Pemetaan Tabel ERD (`backend/prisma/schema.prisma`)

1. `users` (`id`, `email`, `password`, `role`, `is_active`, `created_at`, `updated_at`)
2. `pendaftar` (`id`, `user_id`, `nik`, `nisn`, `nama_lengkap`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `agama`, `no_hp`, `alamat`, `asal_sekolah`, `jurusan_sekolah`, `tahun_lulus`, `nama_ayah`, `nama_ibu`, `pekerjaan_ortu`)
3. `jalur_seleksi` (`id`, `kode_jalur`, `nama_jalur`, `tahun_akademik`, `biaya_pendaftaran`, `tanggal_buka`, `tanggal_tutup`, `is_aktif`)
4. `program_studi` (`id`, `kode_prodi`, `nama_prodi`, `jenjang`, `fakultas`, `kuota`, `is_aktif`)
5. `pendaftaran` (`id`, `no_pendaftaran`, `pendaftar_id`, `jalur_id`, `prodi_id`, `verifikator_id`, `status_pendaftaran`, `status_kelulusan`, `catatan_verifikator`, `tanggal_daftar`)
6. `berkas_pendaftar` (`id`, `pendaftaran_id`, `jenis_berkas`, `file_path`, `status_validasi`, `keterangan_tolak`, `uploaded_at`)
7. `pembayaran` (`id`, `pendaftaran_id`, `kode_invoice`, `jumlah_bayar`, `metode_pembayaran`, `bukti_bayar_path`, `status_bayar`, `waktu_bayar`, `created_at`)
8. `nilai_seleksi` (`id`, `pendaftaran_id`, `nilai_rapor`, `nilai_ujian_cbt`, `nilai_wawancara`, `nilai_akhir`, `catatan_penguji`)

## Menjalankan Proyek

### 1. Konfigurasi Database PostgreSQL
Buat database PostgreSQL (mis. `spmb_online`), lalu sesuaikan `DATABASE_URL` pada `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:PASSWORD_ANDA@localhost:5432/spmb_online?schema=public"
```

### 2. Instalasi, Migrasi & Seed Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```
Backend berjalan di `http://localhost:3000/api` dan dokumentasi Swagger di `http://localhost:3000/api/docs`.

### 3. Menjalankan Frontend Vue
```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

## Akun Demo Hasil Seed

- **Admin Panitia**: `admin@smktunasmedia.sch.id` / `AdminSpmb2026!`
- **Calon Murid (Lulus PPLG)**: `nadia.putri@siswa.smktunasmedia.sch.id` / `Pendaftar2026!`
- **Calon Murid (Menunggu Verifikasi DKV)**: `rakha.pratama@siswa.smktunasmedia.sch.id` / `Pendaftar2026!`
- **Calon Murid (Perlu Revisi Berkas MPLB)**: `siti.aisyah@siswa.smktunasmedia.sch.id` / `Pendaftar2026!`
- **Calon Murid (Terverifikasi LPKC)**: `bima.santoso@siswa.smktunasmedia.sch.id` / `Pendaftar2026!`
