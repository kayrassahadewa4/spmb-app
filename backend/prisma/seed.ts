import {
  JenisKelamin,
  PrismaClient,
  Role,
  StatusBayar,
  StatusKelulusan,
  StatusPendaftaran,
  StatusValidasiBerkas,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'node:fs';
import * as path from 'node:path';

const prisma = new PrismaClient();

function ensureSampleFile(relativePath: string, title: string): string {
  const fullPath = path.join(process.cwd(), 'uploads', relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <rect width="800" height="500" fill="#ffffff" />
  <rect x="28" y="28" width="744" height="444" rx="16" fill="#ffffff" stroke="#5b21b6" stroke-width="3" />
  <rect x="28" y="28" width="744" height="72" rx="16" fill="#5b21b6" />
  <text x="56" y="72" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="700">SPMB SMK TUNAS MEDIA — DOKUMEN PERSYARATAN</text>
  <text x="56" y="155" fill="#1a1625" font-family="sans-serif" font-size="24" font-weight="700">${title}</text>
  <text x="56" y="195" fill="#4e475e" font-family="sans-serif" font-size="16">Berkas simulasi untuk keperluan preview verifikasi panitia SPMB SMK Tunas Media.</text>
  <rect x="56" y="240" width="688" height="170" rx="10" fill="#f7f5fa" stroke="#e8e3f0" stroke-dasharray="6 6" />
  <text x="80" y="300" fill="#5b21b6" font-family="monospace" font-size="15">Status: Tersimpan di penyimpanan lokal uploads/${relativePath}</text>
  <text x="80" y="336" fill="#c2593f" font-family="sans-serif" font-size="15">Catatan: Ganti file ini melalui menu Unggah Berkas pada portal calon siswa.</text>
</svg>`;
  fs.writeFileSync(fullPath, svg, 'utf8');
  return `/uploads/${relativePath.replace(/\\/g, '/')}`;
}

async function main() {
  await prisma.nilaiSeleksi.deleteMany();
  await prisma.pembayaran.deleteMany();
  await prisma.berkasPendaftar.deleteMany();
  await prisma.detailPendaftaran.deleteMany();
  await prisma.pendaftaran.deleteMany();
  await prisma.pendaftar.deleteMany();
  await prisma.persyaratan.deleteMany();
  await prisma.user.deleteMany();
  await prisma.programStudi.deleteMany();
  await prisma.jalurSeleksi.deleteMany();

  const adminPasswordHash = await bcrypt.hash('AdminSpmb2026!', 10);
  const pendaftarPasswordHash = await bcrypt.hash('Pendaftar2026!', 10);

  const adminMain = await prisma.user.create({
    data: {
      email: 'admin@smktunasmedia.sch.id',
      password: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: 'panitia@smktunasmedia.sch.id',
      password: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  // 6 Persyaratan Berkas Dinamis dalam Tabel PostgreSQL `persyaratan`
  const reqPasFoto = await prisma.persyaratan.create({
    data: {
      kode: 'PAS_FOTO',
      nama: 'Pas Foto Berwarna (3x4)',
      deskripsi: 'Pas foto formal terbaru latar belakang rapi untuk kartu peserta seleksi.',
      wajib: true,
      formatDiizinkan: 'jpg,jpeg,png,webp',
      ukuranMaksimalKb: 2048,
      urutan: 1,
      isAktif: true,
    },
  });

  const reqKtpKartu = await prisma.persyaratan.create({
    data: {
      kode: 'KTP_KARTU_PELAJAR',
      nama: 'KIA / Kartu Pelajar / Akta Kelahiran',
      deskripsi: 'Identitas resmi calon peserta didik yang masih berlaku dan terbaca jelas.',
      wajib: true,
      formatDiizinkan: 'pdf,jpg,jpeg,png,webp',
      ukuranMaksimalKb: 3072,
      urutan: 2,
      isAktif: true,
    },
  });

  const reqKk = await prisma.persyaratan.create({
    data: {
      kode: 'KARTU_KELUARGA',
      nama: 'Kartu Keluarga (KK)',
      deskripsi: 'Scan asli Kartu Keluarga terbaru untuk validasi NIK dan domisili peserta.',
      wajib: true,
      formatDiizinkan: 'pdf,jpg,jpeg,png,webp',
      ukuranMaksimalKb: 3072,
      urutan: 3,
      isAktif: true,
    },
  });

  const reqIjazah = await prisma.persyaratan.create({
    data: {
      kode: 'IJAZAH_SKL',
      nama: 'Ijazah SMP/MTs / Surat Keterangan Lulus (SKL)',
      deskripsi: 'Scan ijazah atau SKL resmi yang diterbitkan oleh SMP/MTs asal.',
      wajib: true,
      formatDiizinkan: 'pdf,jpg,jpeg,png,webp',
      ukuranMaksimalKb: 5120,
      urutan: 4,
      isAktif: true,
    },
  });

  const reqRapor = await prisma.persyaratan.create({
    data: {
      kode: 'RAPOR',
      nama: 'Scan Rapor SMP/MTs Semester 1–5',
      deskripsi: 'Rekap nilai rapor semester 1 sampai 5 yang telah dilegalisasi sekolah.',
      wajib: true,
      formatDiizinkan: 'pdf,jpg,jpeg,png',
      ukuranMaksimalKb: 5120,
      urutan: 5,
      isAktif: true,
    },
  });

  await prisma.persyaratan.create({
    data: {
      kode: 'SERTIFIKAT_PRESTASI',
      nama: 'Sertifikat Prestasi / Kartu PIP (Opsional)',
      deskripsi: 'Piagam kejuaraan akademik/non-akademik atau kartu KIP/PKH bila ada.',
      wajib: false,
      formatDiizinkan: 'pdf,jpg,jpeg,png,webp',
      ukuranMaksimalKb: 3072,
      urutan: 6,
      isAktif: true,
    },
  });

  // 4 Jalur Seleksi Resmi
  const jalurPrestasi = await prisma.jalurSeleksi.create({
    data: {
      kodeJalur: 'PRESTASI-2026',
      namaJalur: 'Jalur Prestasi Rapor & Kejuaraan',
      tahunAkademik: '2026/2027',
      biayaPendaftaran: 50000,
      tanggalBuka: new Date('2026-10-01T00:00:00.000Z'),
      tanggalTutup: new Date('2027-04-30T23:59:59.000Z'),
      isAktif: true,
    },
  });

  await prisma.jalurSeleksi.create({
    data: {
      kodeJalur: 'DOMISILI-2026',
      namaJalur: 'Jalur Domisili / Zonasi Sekitar Sekolah',
      tahunAkademik: '2026/2027',
      biayaPendaftaran: 50000,
      tanggalBuka: new Date('2026-11-01T00:00:00.000Z'),
      tanggalTutup: new Date('2027-05-31T23:59:59.000Z'),
      isAktif: true,
    },
  });

  const jalurReguler = await prisma.jalurSeleksi.create({
    data: {
      kodeJalur: 'REGULER-2026',
      namaJalur: 'Jalur Reguler (Tes Minat & Bakat Kejuruan)',
      tahunAkademik: '2026/2027',
      biayaPendaftaran: 50000,
      tanggalBuka: new Date('2026-11-01T00:00:00.000Z'),
      tanggalTutup: new Date('2027-06-30T23:59:59.000Z'),
      isAktif: true,
    },
  });

  const jalurAfirmasi = await prisma.jalurSeleksi.create({
    data: {
      kodeJalur: 'AFIRMASI-PIP-2026',
      namaJalur: 'Jalur Afirmasi & Beasiswa PIP / SKTM',
      tahunAkademik: '2026/2027',
      biayaPendaftaran: 50000,
      tanggalBuka: new Date('2026-11-01T00:00:00.000Z'),
      tanggalTutup: new Date('2027-05-15T23:59:59.000Z'),
      isAktif: true,
    },
  });

  // 4 Jurusan Resmi SMK Tunas Media dilengkapi deskripsi panjang, foto_url, video_url & kata_kunci_minat
  const prodiPplg = await prisma.programStudi.create({
    data: {
      kodeProdi: 'PPLG',
      namaProdi: 'Pengembangan Perangkat Lunak dan Gim',
      jenjang: 'SMK',
      fakultas: 'Teknologi Informasi',
      kuota: 72,
      deskripsi:
        'Konsentrasi Keahlian Pengembangan Perangkat Lunak dan Gim (PPLG) di SMK Tunas Media membekali peserta didik dengan keterampilan rekayasa aplikasi web modern, pengembangan aplikasi mobile Android, perancangan basis data relasional, serta pembuatan gim interaktif 2D dan 3D. Siswa dibimbing secara intensif melalui proyek nyata industri perangkat lunak mulai dari analisis kebutuhan pengguna, desain antarmuka UI/UX yang ramah pengguna, penulisan kode backend API yang aman, hingga pengujian dan deployment ke cloud. Lulusan PPLG siap bekerja sebagai Junior Web Developer, Mobile App Programmer, QA Engineer, maupun melanjutkan kuliah di rumpun informatika dan teknik komputer.',
      fotoUrl: '/media/jurusan/pplg.png',
      videoUrl: '/media/video/pplg.mp4',
      kataKunciMinat:
        'teknologi, digital, komputer, pemrograman, aplikasi, web, desain, antarmuka, ui, multimedia, sistem, logika, kreatif',
      isAktif: true,
    },
  });

  const prodiDkv = await prisma.programStudi.create({
    data: {
      kodeProdi: 'DKV',
      namaProdi: 'Desain Komunikasi Visual',
      jenjang: 'SMK',
      fakultas: 'Seni & Ekonomi Kreatif',
      kuota: 72,
      deskripsi:
        'Konsentrasi Keahlian Desain Komunikasi Visual (DKV) melatih calon kreator digital agar mahir mengolah pesan visual menjadi karya komersial yang estetis dan komunikatif. Kurikulum memadukan prinsip tipografi, ilustrasi digital, desain identitas merek (branding), tata letak media cetak maupun digital, desain antarmuka UI/UX, serta teknik fotografi dan produksi video studio. Peserta didik mempraktikkan alur kerja agensi kreatif melalui studio produksi internal SMK Tunas Media yang bekerja sama dengan mitra UMKM dan industri media nasional. Lulusan berpeluang berkarier sebagai Graphic Designer, Brand Specialist, Illustrator, Video Editor, maupun Digital Creative Freelancer.',
      fotoUrl: '/media/jurusan/dkv.png',
      videoUrl: '/media/video/dkv.mp4',
      kataKunciMinat:
        'desain, kreatif, digital, teknologi, multimedia, antarmuka, ui, komunikasi, branding, fotografi, konten, komputer, bisnis',
      isAktif: true,
    },
  });

  const prodiMplb = await prisma.programStudi.create({
    data: {
      kodeProdi: 'MPLB',
      namaProdi: 'Manajemen Perkantoran dan Layanan Bisnis',
      jenjang: 'SMK',
      fakultas: 'Bisnis & Manajemen',
      kuota: 72,
      deskripsi:
        'Konsentrasi Keahlian Manajemen Perkantoran dan Layanan Bisnis (MPLB) menyiapkan tenaga administrasi profesional yang cekatan dalam tata kelola kantor modern berbasis teknologi digital. Siswa mempelajari manajemen dokumen dan kearsipan elektronik, penyusunan korespondensi bisnis Indonesia dan Inggris, pengelolaan jadwal pimpinan, protokoler layanan publik, pengoperasian perangkat lunak perkantoran kolaboratif, serta standar pelayanan prima kepada klien. Dilengkapi laboratorium smart office dan simulasi front-office perusahaan, lulusan MPLB banyak terserap sebagai Office Coordinator, Staf Administrasi SDM, Corporate Secretary, dan Customer Service Executive di sektor swasta maupun instansi.',
      fotoUrl: '/media/jurusan/mplb.png',
      videoUrl: '/media/video/mplb.mp4',
      kataKunciMinat:
        'bisnis, administrasi, komunikasi, pelayanan, digital, sistem, manajemen, perkantoran, klien, profesional, manusia',
      isAktif: true,
    },
  });

  const prodiLpkc = await prisma.programStudi.create({
    data: {
      kodeProdi: 'LPKC',
      namaProdi: 'Layanan Penunjang Keperawatan dan Caregiving',
      jenjang: 'SMK',
      fakultas: 'Kesehatan & Pekerjaan Sosial',
      kuota: 36,
      deskripsi:
        'Konsentrasi Keahlian Layanan Penunjang Keperawatan dan Caregiving (LPKC) membentuk tenaga muda bidang kesehatan yang kompeten, empatik, dan disiplin terhadap standar keselamatan pasien. Pembelajaran mencakup prosedur dasar asistensi keperawatan, pemantauan tanda vital, pengendalian infeksi di fasilitas klinik, komunikasi terapeutik bersama pasien dan keluarga, pertolongan pertama kegawatdaruratan dasar, serta praktik pendampingan lansia dan homecare modern. Siswa dibimbing praktisi perawat berpengalaman di ruang praktik kesehatan SMK Tunas Media sehingga siap bekerja di klinik, panti wreda modern, layanan homecare, administrasi rumah sakit, maupun melanjutkan studi keperawatan.',
      fotoUrl: '/media/jurusan/lpkc.png',
      videoUrl: '/media/video/lpkc.mp4',
      kataKunciMinat:
        'pelayanan, komunikasi, manusia, empati, administrasi, klinis, kesehatan, keperawatan, profesional, pendampingan',
      isAktif: true,
    },
  });

  const sampleDocFoto = ensureSampleFile('samples/pas-foto-nadia.svg', 'Pas Foto 3x4 - Peserta');
  const sampleDocRapor = ensureSampleFile('samples/rapor-sample.svg', 'Scan Rapor SMP/MTs Semester 1-5');
  const sampleDocIjazah = ensureSampleFile('samples/ijazah-sample.svg', 'Ijazah / Surat Keterangan Lulus SMP/MTs');
  const sampleDocKtp = ensureSampleFile('samples/ktp-kk-sample.svg', 'KIA / Kartu Pelajar & Kartu Keluarga');
  const sampleBuktiBayar = ensureSampleFile('samples/bukti-transfer-sample.svg', 'Bukti Pembayaran SPMB');

  // 1. Nadia: Terverifikasi + Pembayaran Lunas (2 Jurusan = Rp 100.000) + Lulus -> Kartu Peserta aktif
  const userNadia = await prisma.user.create({
    data: {
      email: 'nadia.putri@siswa.smktunasmedia.sch.id',
      password: pendaftarPasswordHash,
      role: Role.PENDAFTAR,
      isActive: true,
    },
  });

  const pendaftarNadia = await prisma.pendaftar.create({
    data: {
      userId: userNadia.id,
      nik: '3276014502110001',
      nisn: '0114521901',
      namaLengkap: 'Nadia Putri Maharani',
      jenisKelamin: JenisKelamin.PEREMPUAN,
      tempatLahir: 'Depok',
      tanggalLahir: new Date('2011-02-15'),
      agama: 'Islam',
      noHp: '081234567890',
      alamat: 'Jl. Margonda Raya No. 14, Beji, Kota Depok, Jawa Barat',
      asalSekolah: 'SMPN 5 Depok',
      jurusanSekolah: 'Reguler / Umum',
      tahunLulus: 2026,
      namaAyah: 'Hendra Wijaya',
      namaIbu: 'Ratna Sari',
      pekerjaanOrtu: 'Pegawai Negeri Sipil',
    },
  });

  const regNadia = await prisma.pendaftaran.create({
    data: {
      noPendaftaran: 'SPMB-2026-0001',
      pendaftarId: pendaftarNadia.id,
      jalurId: jalurPrestasi.id,
      prodiId: prodiPplg.id,
      verifikatorId: adminMain.id,
      statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
      statusKelulusan: StatusKelulusan.LULUS,
      catatanVerifikator: 'Seluruh berkas wajib Valid dan terverifikasi.',
      tanggalDaftar: new Date('2026-11-10T08:30:00.000Z'),
    },
  });

  await prisma.detailPendaftaran.createMany({
    data: [
      { pendaftaranId: regNadia.id, prodiId: prodiPplg.id, pilihanKe: 1 },
      { pendaftaranId: regNadia.id, prodiId: prodiDkv.id, pilihanKe: 2 },
    ],
  });

  await prisma.berkasPendaftar.createMany({
    data: [
      { pendaftaranId: regNadia.id, persyaratanId: reqPasFoto.id, jenisBerkas: 'PAS_FOTO', filePath: sampleDocFoto, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regNadia.id, persyaratanId: reqKtpKartu.id, jenisBerkas: 'KTP_KARTU_PELAJAR', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regNadia.id, persyaratanId: reqKk.id, jenisBerkas: 'KARTU_KELUARGA', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regNadia.id, persyaratanId: reqIjazah.id, jenisBerkas: 'IJAZAH_SKL', filePath: sampleDocIjazah, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regNadia.id, persyaratanId: reqRapor.id, jenisBerkas: 'RAPOR', filePath: sampleDocRapor, statusValidasi: StatusValidasiBerkas.VALID },
    ],
  });

  await prisma.pembayaran.create({
    data: {
      pendaftaranId: regNadia.id,
      kodeInvoice: 'INV-2026-0001',
      jumlahBayar: 100000,
      metodePembayaran: 'TRANSFER_VA',
      buktiBayarPath: sampleBuktiBayar,
      statusBayar: StatusBayar.LUNAS,
      waktuBayar: new Date('2026-11-10T10:15:00.000Z'),
    },
  });

  await prisma.nilaiSeleksi.create({
    data: {
      pendaftaranId: regNadia.id,
      nilaiRapor: 92.5,
      nilaiUjianCbt: 88.0,
      nilaiWawancara: 90.0,
      nilaiAkhir: 89.85,
      catatanPenguji: 'Kandidat sangat baik di logika dasar serta memiliki minat tinggi pada jurusan PPLG.',
    },
  });

  // 2. Rakha: Menunggu Verifikasi (2 Jurusan = Rp 100.000, belum bisa bayar sebelum Terverifikasi)
  const userRakha = await prisma.user.create({
    data: {
      email: 'rakha.pratama@siswa.smktunasmedia.sch.id',
      password: pendaftarPasswordHash,
      role: Role.PENDAFTAR,
      isActive: true,
    },
  });

  const pendaftarRakha = await prisma.pendaftar.create({
    data: {
      userId: userRakha.id,
      nik: '3174021205110004',
      nisn: '0119912345',
      namaLengkap: 'Rakha Pratama Putra',
      jenisKelamin: JenisKelamin.LAKI_LAKI,
      tempatLahir: 'Jakarta',
      tanggalLahir: new Date('2011-05-12'),
      agama: 'Islam',
      noHp: '081398765432',
      alamat: 'Jl. Tebet Timur Dalam No. 28, Tebet, Jakarta Selatan',
      asalSekolah: 'SMPN 115 Jakarta',
      jurusanSekolah: 'Reguler / Umum',
      tahunLulus: 2026,
      namaAyah: 'Budi Santoso',
      namaIbu: 'Dewi Anggraini',
      pekerjaanOrtu: 'Wiraswasta',
    },
  });

  const regRakha = await prisma.pendaftaran.create({
    data: {
      noPendaftaran: 'SPMB-2026-0002',
      pendaftarId: pendaftarRakha.id,
      jalurId: jalurReguler.id,
      prodiId: prodiDkv.id,
      statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI,
      statusKelulusan: StatusKelulusan.PROSES_SELEKSI,
      tanggalDaftar: new Date('2026-11-22T09:10:00.000Z'),
    },
  });

  await prisma.detailPendaftaran.createMany({
    data: [
      { pendaftaranId: regRakha.id, prodiId: prodiDkv.id, pilihanKe: 1 },
      { pendaftaranId: regRakha.id, prodiId: prodiPplg.id, pilihanKe: 2 },
    ],
  });

  await prisma.berkasPendaftar.createMany({
    data: [
      { pendaftaranId: regRakha.id, persyaratanId: reqPasFoto.id, jenisBerkas: 'PAS_FOTO', filePath: sampleDocFoto, statusValidasi: StatusValidasiBerkas.MENUNGGU },
      { pendaftaranId: regRakha.id, persyaratanId: reqKtpKartu.id, jenisBerkas: 'KTP_KARTU_PELAJAR', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.MENUNGGU },
      { pendaftaranId: regRakha.id, persyaratanId: reqKk.id, jenisBerkas: 'KARTU_KELUARGA', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.MENUNGGU },
      { pendaftaranId: regRakha.id, persyaratanId: reqIjazah.id, jenisBerkas: 'IJAZAH_SKL', filePath: sampleDocIjazah, statusValidasi: StatusValidasiBerkas.MENUNGGU },
      { pendaftaranId: regRakha.id, persyaratanId: reqRapor.id, jenisBerkas: 'RAPOR', filePath: sampleDocRapor, statusValidasi: StatusValidasiBerkas.MENUNGGU },
    ],
  });

  // Invoice belum diterbitkan untuk Rakha karena pendaftaran belum diverifikasi Admin.

  // 3. Siti: Ditolak 1 berkas (RAPOR Ditolak -> status pendaftaran DITOLAK -> siap uji unggah ulang)
  const userSiti = await prisma.user.create({
    data: {
      email: 'siti.aisyah@siswa.smktunasmedia.sch.id',
      password: pendaftarPasswordHash,
      role: Role.PENDAFTAR,
      isActive: true,
    },
  });

  const pendaftarSiti = await prisma.pendaftar.create({
    data: {
      userId: userSiti.id,
      nik: '3271095407110002',
      nisn: '0117711223',
      namaLengkap: 'Siti Aisyah Rahmawati',
      jenisKelamin: JenisKelamin.PEREMPUAN,
      tempatLahir: 'Bogor',
      tanggalLahir: new Date('2011-07-14'),
      agama: 'Islam',
      noHp: '085611223344',
      alamat: 'Jl. Pajajaran Indah No. 9, Bogor Timur, Kota Bogor',
      asalSekolah: 'MTsN 1 Bogor',
      jurusanSekolah: 'Reguler / Umum',
      tahunLulus: 2026,
      namaAyah: 'Ahmad Fauzi',
      namaIbu: 'Nurul Hidayah',
      pekerjaanOrtu: 'Karyawan Swasta',
    },
  });

  const regSiti = await prisma.pendaftaran.create({
    data: {
      noPendaftaran: 'SPMB-2026-0003',
      pendaftarId: pendaftarSiti.id,
      jalurId: jalurReguler.id,
      prodiId: prodiMplb.id,
      verifikatorId: adminMain.id,
      statusPendaftaran: StatusPendaftaran.DITOLAK,
      statusKelulusan: StatusKelulusan.PROSES_SELEKSI,
      catatanVerifikator: 'Berkas Scan Rapor SMP/MTs Semester 1–5 ditolak. Silakan unggah ulang dokumen perbaikan.',
      tanggalDaftar: new Date('2026-11-18T14:00:00.000Z'),
    },
  });

  await prisma.detailPendaftaran.create({
    data: { pendaftaranId: regSiti.id, prodiId: prodiMplb.id, pilihanKe: 1 },
  });

  await prisma.berkasPendaftar.createMany({
    data: [
      { pendaftaranId: regSiti.id, persyaratanId: reqPasFoto.id, jenisBerkas: 'PAS_FOTO', filePath: sampleDocFoto, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regSiti.id, persyaratanId: reqKtpKartu.id, jenisBerkas: 'KTP_KARTU_PELAJAR', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regSiti.id, persyaratanId: reqKk.id, jenisBerkas: 'KARTU_KELUARGA', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regSiti.id, persyaratanId: reqIjazah.id, jenisBerkas: 'IJAZAH_SKL', filePath: sampleDocIjazah, statusValidasi: StatusValidasiBerkas.VALID },
      {
        pendaftaranId: regSiti.id,
        persyaratanId: reqRapor.id,
        jenisBerkas: 'RAPOR',
        filePath: sampleDocRapor,
        statusValidasi: StatusValidasiBerkas.DITOLAK,
        keteranganTolak: 'Halaman nilai semester 5 buram dan belum terlihat cap sekolah asal.',
      },
    ],
  });

  // Invoice belum diterbitkan untuk Siti karena berkas masih ditolak / belum diverifikasi Admin.

  // 4. Bima: Semua berkas VALID -> status TERVERIFIKASI -> Kode Pembayaran terbit (BELUM_BAYAR) siap diajukan ke Admin (Rp 50.000)
  const userBima = await prisma.user.create({
    data: {
      email: 'bima.santoso@siswa.smktunasmedia.sch.id',
      password: pendaftarPasswordHash,
      role: Role.PENDAFTAR,
      isActive: true,
    },
  });

  const pendaftarBima = await prisma.pendaftar.create({
    data: {
      userId: userBima.id,
      nik: '3201011903110005',
      nisn: '0113344556',
      namaLengkap: 'Bima Aryo Santoso',
      jenisKelamin: JenisKelamin.LAKI_LAKI,
      tempatLahir: 'Bogor',
      tanggalLahir: new Date('2011-03-19'),
      agama: 'Kristen',
      noHp: '082144556677',
      alamat: 'Jl. Tegar Beriman No. 5, Cibinong, Kabupaten Bogor',
      asalSekolah: 'SMPN 2 Cibinong',
      jurusanSekolah: 'Reguler / Umum',
      tahunLulus: 2026,
      namaAyah: 'Yohanes Santoso',
      namaIbu: 'Maria Kristanti',
      pekerjaanOrtu: 'Guru SMP',
    },
  });

  const regBima = await prisma.pendaftaran.create({
    data: {
      noPendaftaran: 'SPMB-2026-0004',
      pendaftarId: pendaftarBima.id,
      jalurId: jalurAfirmasi.id,
      prodiId: prodiLpkc.id,
      verifikatorId: adminMain.id,
      statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
      statusKelulusan: StatusKelulusan.PROSES_SELEKSI,
      catatanVerifikator: 'Seluruh berkas wajib Valid dan terverifikasi. Silakan lanjutkan pembayaran biaya pendaftaran.',
      tanggalDaftar: new Date('2026-11-20T07:45:00.000Z'),
    },
  });

  await prisma.detailPendaftaran.create({
    data: { pendaftaranId: regBima.id, prodiId: prodiLpkc.id, pilihanKe: 1 },
  });

  await prisma.berkasPendaftar.createMany({
    data: [
      { pendaftaranId: regBima.id, persyaratanId: reqPasFoto.id, jenisBerkas: 'PAS_FOTO', filePath: sampleDocFoto, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regBima.id, persyaratanId: reqKtpKartu.id, jenisBerkas: 'KTP_KARTU_PELAJAR', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regBima.id, persyaratanId: reqKk.id, jenisBerkas: 'KARTU_KELUARGA', filePath: sampleDocKtp, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regBima.id, persyaratanId: reqIjazah.id, jenisBerkas: 'IJAZAH_SKL', filePath: sampleDocIjazah, statusValidasi: StatusValidasiBerkas.VALID },
      { pendaftaranId: regBima.id, persyaratanId: reqRapor.id, jenisBerkas: 'RAPOR', filePath: sampleDocRapor, statusValidasi: StatusValidasiBerkas.VALID },
    ],
  });

  await prisma.pembayaran.create({
    data: {
      pendaftaranId: regBima.id,
      kodeInvoice: 'INV-2026-0004',
      jumlahBayar: 50000,
      metodePembayaran: 'TRANSFER_VA',
      statusBayar: StatusBayar.BELUM_BAYAR,
    },
  });

  console.log('Seed SPMB SMK Tunas Media (Aligned with 100-Point Rubric) selesai.');
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
