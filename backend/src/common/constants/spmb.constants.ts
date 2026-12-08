import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';

export const JENIS_BERKAS_LIST = [
  {
    kode: 'PAS_FOTO',
    label: 'Pas Foto Berwarna (3x4)',
    wajib: true,
    keterangan: 'Latar belakang rapi, format JPG/PNG/PDF maksimal 5 MB.',
  },
  {
    kode: 'KTP_KARTU_PELAJAR',
    label: 'KIA / Kartu Pelajar / Akta Kelahiran',
    wajib: true,
    keterangan: 'Identitas resmi calon peserta didik yang masih berlaku.',
  },
  {
    kode: 'KARTU_KELUARGA',
    label: 'Kartu Keluarga (KK)',
    wajib: true,
    keterangan: 'Scan asli Kartu Keluarga yang jelas terbaca.',
  },
  {
    kode: 'IJAZAH_SKL',
    label: 'Ijazah SMP/MTs / Surat Keterangan Lulus (SKL)',
    wajib: true,
    keterangan: 'Ijazah atau SKL resmi dari SMP/MTs asal.',
  },
  {
    kode: 'RAPOR',
    label: 'Scan Rapor SMP/MTs Semester 1–5',
    wajib: true,
    keterangan: 'Rekap nilai rapor yang telah dilegalisir sekolah asal.',
  },
  {
    kode: 'SERTIFIKAT_PRESTASI',
    label: 'Sertifikat Prestasi / Kartu PIP (Opsional)',
    wajib: false,
    keterangan: 'Piagam lomba, prestasi akademik/non-akademik, atau Kartu PIP jika ada.',
  },
] as const;

export const ALLOWED_JENIS_BERKAS = JENIS_BERKAS_LIST.map((item) => item.kode);

export const METODE_PEMBAYARAN_LIST = [
  { kode: 'TRANSFER_VA', label: 'Virtual Account Bank (Mandiri / BNI / BRI)' },
  { kode: 'QRIS', label: 'QRIS Resmi Sekolah' },
  { kode: 'E_WALLET', label: 'Dompet Digital (GoPay / OVO / DANA / ShopeePay)' },
  { kode: 'TELLER_BANK', label: 'Pembayaran Langsung Tata Usaha / Loket Sekolah' },
] as const;

export const BIAYA_PER_JURUSAN = 50_000;
export const EPAYMENT_TIMEOUT_MS = 10 * 60 * 1000; // 10 menit

export const BOBOT_NILAI = {
  rapor: 0.3,
  cbt: 0.45,
  wawancara: 0.25,
} as const;

export function hitungNilaiAkhir(rapor: number, cbt: number, wawancara: number): number {
  const total =
    rapor * BOBOT_NILAI.rapor +
    cbt * BOBOT_NILAI.cbt +
    wawancara * BOBOT_NILAI.wawancara;
  return Math.round(total * 100) / 100;
}

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.doc',
  '.docx',
]);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function createUploadMulterOptions(
  subfolder: 'berkas' | 'pembayaran' | 'daftar-ulang',
) {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const uploadRoot = process.env.UPLOAD_DIR || 'uploads';
        const targetDir = path.join(process.cwd(), uploadRoot, subfolder);
        fs.mkdirSync(targetDir, { recursive: true });
        cb(null, targetDir);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
        cb(null, `${subfolder}-${uniqueSuffix}${ext}`);
      },
    }),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10 MB upper buffer; per-persyaratan size enforced in service
    },
    fileFilter: (
      _req: unknown,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(
          new BadRequestException(
            'Format file tidak didukung. Gunakan PDF, JPG, PNG, atau WEBP.',
          ),
          false,
        );
      }
      cb(null, true);
    },
  };
}

const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.ogg', '.mov']);
const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
]);

export function createVideoUploadMulterOptions() {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const uploadRoot = process.env.UPLOAD_DIR || 'uploads';
        const targetDir = path.join(process.cwd(), uploadRoot, 'video');
        fs.mkdirSync(targetDir, { recursive: true });
        cb(null, targetDir);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
        cb(null, `video-${uniqueSuffix}${ext}`);
      },
    }),
    limits: {
      fileSize: 50 * 1024 * 1024, // 50 MB
    },
    fileFilter: (
      _req: unknown,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (
        !ALLOWED_VIDEO_EXTENSIONS.has(ext) ||
        !ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype)
      ) {
        return cb(
          new BadRequestException(
            'Format video tidak didukung. Gunakan MP4, WEBM, OGG, atau MOV (maksimal 50 MB).',
          ),
          false,
        );
      }
      cb(null, true);
    },
  };
}
