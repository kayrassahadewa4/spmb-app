import {
  BookOpen,
  Briefcase,
  Code2,
  HeartPulse,
  Palette,
} from 'lucide-vue-next';
import type { ProgramStudi } from '../types/spmb';

export interface MajorMeta {
  icon: typeof Code2;
  tone: 'teal' | 'terracotta';
  tagline: string;
  summary: string;
  kompetensi: string[];
  prospekKarir: string[];
}

export const MAJOR_META_MAP: Record<string, MajorMeta> = {
  PPLG: {
    icon: Code2,
    tone: 'teal',
    tagline: 'Teknologi Informasi & Rekayasa Perangkat Lunak',
    summary:
      'Mempelajari pengembangan aplikasi web modern, aplikasi mobile, basis data, desain antarmuka, serta pemrograman gim interaktif berbasis proyek.',
    kompetensi: [
      'Pemrograman Web & REST API',
      'Aplikasi Mobile & Basis Data SQL',
      'Pengembangan Gim 2D/3D Interaktif',
    ],
    prospekKarir: [
      'Junior Web Developer',
      'Mobile App Programmer',
      'Game & UI Engineer',
    ],
  },
  DKV: {
    icon: Palette,
    tone: 'terracotta',
    tagline: 'Seni Rupa Terapan & Ekonomi Kreatif Digital',
    summary:
      'Mengasah kreativitas desain grafis, identitas visual merek (branding), ilustrasi digital, fotografi komersial, serta produksi konten multimedia.',
    kompetensi: [
      'Tipografi, Ilustrasi & Tata Letak Cetak',
      'Desain Identitas Merek & UI/UX',
      'Fotografi, Videografi & Motion Graphic',
    ],
    prospekKarir: [
      'Graphic Designer',
      'Brand & Visual Content Creator',
      'Multimedia Production Specialist',
    ],
  },
  MPLB: {
    icon: Briefcase,
    tone: 'teal',
    tagline: 'Bisnis, Tata Kelola Perkantoran & Layanan Publik',
    summary:
      'Membekali ketrampilan tata kelola perkantoran modern, administrasi arsip digital, korespondensi bisnis, serta pelayanan prima berstandar perusahaan.',
    kompetensi: [
      'Manajemen Dokumen & Kearsipan Digital',
      'Korespondensi & Protokoler Kantor',
      'Aplikasi Perkantoran & Layanan Pelanggan',
    ],
    prospekKarir: [
      'Staf Administrasi Profesional',
      'Secretary / Office Coordinator',
      'Customer Relation Specialist',
    ],
  },
  LPKC: {
    icon: HeartPulse,
    tone: 'terracotta',
    tagline: 'Layanan Kesehatan Dasar & Pendampingan Humanis',
    summary:
      'Melatih kompetensi asisten keperawatan dasar, pemantauan tanda vital, komunikasi terapeutik, pertolongan pertama, dan layanan caregiving profesional.',
    kompetensi: [
      'Prosedur Dasar Asistensi Keperawatan',
      'Komunikasi Terapeutik & Etika Medis',
      'Pendampingan Kesehatan & Caregiving',
    ],
    prospekKarir: [
      'Asisten Tenaga Keperawatan',
      'Homecare & Elderly Caregiver',
      'Staf Administrasi Klinik/RS',
    ],
  },
};

export function getMajorMeta(kode: string): MajorMeta {
  return (
    MAJOR_META_MAP[kode] || {
      icon: BookOpen,
      tone: 'teal',
      tagline: 'Konsentrasi Keahlian Vokasi Terpadu',
      summary:
        'Program keahlian SMK berbasis praktik laboratorium, pembelajaran proyek, dan uji sertifikasi kompetensi.',
      kompetensi: [
        'Praktik Kejuruan Terstruktur',
        'Proyek Industri & Kewirausahaan',
        'Sertifikasi Kompetensi Lulusan',
      ],
      prospekKarir: ['Tenaga Vokasi Terampil', 'Wirausaha Mandiri'],
    }
  );
}

export function kuotaRatio(prodi: ProgramStudi): number {
  if (!prodi.kuota) return 0;
  const terisi = prodi.terisiLulus ?? 0;
  return Math.min(100, Math.round((terisi / prodi.kuota) * 100));
}

export const ALUR_STEPS = [
  {
    no: '01',
    title: 'Daftar Akun & Lengkapi Biodata',
    desc: 'Buat akun pendaftar lalu isi NIK, NISN, data SMP/MTs asal, dan identitas orang tua/wali.',
  },
  {
    no: '02',
    title: 'Pilih Jalur & Jurusan SMK',
    desc: 'Tentukan skema jalur seleksi yang sesuai serta konsentrasi keahlian SMK pilihan Anda.',
  },
  {
    no: '03',
    title: 'Unggah Berkas Persyaratan',
    desc: 'Kirim scan/foto Pas Foto, Kartu Pelajar/KIA, KK, Ijazah/SKL SMP/MTs, dan Rapor semester 1–5.',
  },
  {
    no: '04',
    title: 'Konfirmasi Biaya & Invoice',
    desc: 'Selesaikan pembayaran sesuai kode tagihan (atau langsung berstatus Lunas untuk Beasiswa PIP).',
  },
  {
    no: '05',
    title: 'Verifikasi Tim Panitia SPMB',
    desc: 'Panitia memeriksa validitas dokumen dan mengonfirmasi status pendaftaran secara real-time.',
  },
  {
    no: '06',
    title: 'Seleksi & Pengumuman Kelulusan',
    desc: 'Unduh kartu peserta resmi, ikuti evaluasi seleksi, dan pantau hasil kelulusan di portal.',
  },
];

export const DOKUMEN_WAJIB = [
  'Pas Foto resmi ukuran 3x4 berlatar belakang jelas',
  'Kartu Identitas Anak (KIA) / Kartu Pelajar SMP/MTs',
  'Kartu Keluarga (KK) terbaru untuk validasi domisili & NIK',
  'Ijazah atau Surat Keterangan Lulus (SKL) SMP/MTs',
  'Scan Rapor Semester 1 sampai 5 yang telah dilegalisasi',
  'Sertifikat prestasi akademik/non-akademik atau KIP (khusus jalur terkait)',
];

export const FAQ_ITEMS = [
  {
    q: 'Apa perbedaan halaman Penjelasan Aplikasi dan halaman Beranda?',
    a: 'Halaman Penjelasan Aplikasi memperkenalkan sistem SPMB SMK Tunas Media, fitur utama, dan tujuan portal. Setelah menekan "Mulai Pendaftaran Baru", Anda masuk ke Beranda utama yang menampilkan statistik gelombang aktif, ringkasan 4 jurusan, jadwal jalur, dan akses pendaftaran akun.',
  },
  {
    q: 'Apakah calon murid harus membuat akun terlebih dahulu sebelum mendaftar?',
    a: 'Ya. Anda dapat bebas membaca informasi Beranda, Jurusan, Jalur Seleksi, dan Panduan terlebih dahulu. Untuk mengisi biodata, memilih jurusan, dan mengunggah berkas, silakan buat akun di menu Daftar Akun atau masuk melalui halaman Masuk Portal.',
  },
  {
    q: 'Apakah tersedia jalur bebas biaya pendaftaran bagi keluarga penerima KIP/PKH?',
    a: 'Tersedia. Melalui jalur Beasiswa & Bantuan Pendidikan (PIP), biaya pendaftaran adalah Rp 0 dan invoice akan terkonfirmasi lunas secara otomatis saat pengajuan dibuat.',
  },
  {
    q: 'Bagaimana jika ada berkas yang ditolak atau perlu diperbaiki oleh panitia?',
    a: 'Status pendaftaran akan berubah menjadi Perlu Revisi disertai catatan spesifik dari verifikator pada Beranda Pendaftar dan menu Unggah Berkas. Anda cukup mengganti dokumen terkait lalu mengirim ulang untuk diperiksa kembali.',
  },
  {
    q: 'Apakah Admin Panitia dan Calon Murid masuk melalui halaman login yang sama?',
    a: 'Ya, seluruh pengguna masuk melalui halaman Masuk Portal (/login). Setelah berhasil terotentikasi, sistem mengarahkan otomatis ke workspace Pendaftar atau Admin Panitia sesuai peran akun.',
  },
];
