import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StatusBayar, StatusPendaftaran, StatusValidasiBerkas } from '@prisma/client';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BIAYA_PER_JURUSAN } from '../common/constants/spmb.constants';
import { PrismaService } from '../prisma/prisma.service';
import { ValidateBerkasDto } from './dto/berkas.dto';

@Injectable()
export class BerkasService {
  constructor(private readonly prisma: PrismaService) {}

  async getJenisBerkasList() {
    const items = await this.prisma.persyaratan.findMany({
      where: { isAktif: true },
      orderBy: [{ urutan: 'asc' }, { id: 'asc' }],
    });

    return items.map((item) => ({
      id: item.id,
      kode: item.kode,
      nama: item.nama,
      label: item.nama,
      deskripsi: item.deskripsi,
      keterangan: item.deskripsi,
      wajib: item.wajib,
      formatDiizinkan: item.formatDiizinkan,
      ukuranMaksimalKb: item.ukuranMaksimalKb,
      urutan: item.urutan,
    }));
  }

  async uploadBerkas(
    pendaftaranId: number,
    userId: number,
    jenisBerkas: string,
    file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File berkas wajib dipilih.');
    }

    const tempRelativePath = `/uploads/berkas/${file.filename}`;
    const normalizedKode = jenisBerkas.trim().toUpperCase();

    const persyaratan = await this.prisma.persyaratan.findFirst({
      where: { kode: normalizedKode, isAktif: true },
    });
    if (!persyaratan) {
      this.removeFileIfUserUpload(tempRelativePath);
      throw new BadRequestException(
        `Persyaratan berkas "${normalizedKode}" tidak ditemukan atau tidak aktif.`,
      );
    }

    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id: pendaftaranId },
      include: { pendaftar: true },
    });

    if (!pendaftaran) {
      this.removeFileIfUserUpload(tempRelativePath);
      throw new NotFoundException('Pendaftaran tidak ditemukan.');
    }

    if (pendaftaran.pendaftar.userId !== userId) {
      this.removeFileIfUserUpload(tempRelativePath);
      throw new ForbiddenException(
        'Anda tidak berhak mengunggah berkas pada pendaftaran ini.',
      );
    }

    if (pendaftaran.statusPendaftaran === StatusPendaftaran.TERVERIFIKASI) {
      this.removeFileIfUserUpload(tempRelativePath);
      throw new BadRequestException(
        'Berkas tidak dapat diubah karena pendaftaran sudah berstatus Terverifikasi.',
      );
    }

    // Validasi format dan ukuran sesuai tabel PERSYARATAN
    const ext = path.extname(file.originalname).toLowerCase().replace(/^\./, '');
    const allowedFormats = persyaratan.formatDiizinkan
      .split(',')
      .map((f) => f.trim().toLowerCase().replace(/^\./, ''))
      .filter(Boolean);

    if (!allowedFormats.includes(ext)) {
      this.removeFileIfUserUpload(tempRelativePath);
      throw new BadRequestException(
        `Format file ".${ext}" tidak sesuai persyaratan ${persyaratan.nama}. Format diizinkan: ${allowedFormats.join(', ').toUpperCase()}.`,
      );
    }

    const maxBytes = persyaratan.ukuranMaksimalKb * 1024;
    if (file.size > maxBytes) {
      this.removeFileIfUserUpload(tempRelativePath);
      const maxLabel =
        persyaratan.ukuranMaksimalKb >= 1024
          ? `${(persyaratan.ukuranMaksimalKb / 1024).toFixed(1).replace(/\.0$/, '')} MB`
          : `${persyaratan.ukuranMaksimalKb} KB`;
      throw new BadRequestException(
        `Ukuran file melebihi batas maksimal ${maxLabel} untuk berkas ${persyaratan.nama}.`,
      );
    }

    const existing = await this.prisma.berkasPendaftar.findUnique({
      where: {
        pendaftaranId_jenisBerkas: {
          pendaftaranId,
          jenisBerkas: persyaratan.kode,
        },
      },
    });

    let savedRecord;
    if (existing) {
      savedRecord = await this.prisma.berkasPendaftar.update({
        where: { id: existing.id },
        data: {
          persyaratanId: persyaratan.id,
          filePath: tempRelativePath,
          statusValidasi: StatusValidasiBerkas.MENUNGGU,
          keteranganTolak: null,
          uploadedAt: new Date(),
        },
      });
      this.removeFileIfUserUpload(existing.filePath);
    } else {
      savedRecord = await this.prisma.berkasPendaftar.create({
        data: {
          pendaftaranId,
          persyaratanId: persyaratan.id,
          jenisBerkas: persyaratan.kode,
          filePath: tempRelativePath,
          statusValidasi: StatusValidasiBerkas.MENUNGGU,
        },
      });
    }

    // Recompute pendaftaran status if any previous doc had DITOLAK/PERLU_REVISI
    const allDocs = await this.prisma.berkasPendaftar.findMany({
      where: { pendaftaranId },
    });
    const stillRejected = allDocs.some(
      (b) => b.statusValidasi === StatusValidasiBerkas.DITOLAK,
    );
    await this.prisma.pendaftaran.update({
      where: { id: pendaftaranId },
      data: {
        statusPendaftaran: stillRejected
          ? StatusPendaftaran.DITOLAK
          : StatusPendaftaran.MENUNGGU_VERIFIKASI,
        ...(stillRejected ? {} : { catatanVerifikator: null }),
      },
    });

    return savedRecord;
  }

  async validateBerkas(id: number, adminId: number, dto: ValidateBerkasDto) {
    const existing = await this.prisma.berkasPendaftar.findUnique({
      where: { id },
      include: { persyaratan: true },
    });
    if (!existing) {
      throw new NotFoundException('Berkas tidak ditemukan.');
    }

    if (
      dto.statusValidasi === StatusValidasiBerkas.DITOLAK &&
      !dto.keteranganTolak?.trim()
    ) {
      throw new BadRequestException(
        'Alasan penolakan berkas wajib diisi saat menolak berkas.',
      );
    }

    const updated = await this.prisma.berkasPendaftar.update({
      where: { id },
      data: {
        statusValidasi: dto.statusValidasi,
        keteranganTolak:
          dto.statusValidasi === StatusValidasiBerkas.DITOLAK
            ? dto.keteranganTolak?.trim()
            : null,
      },
    });

    // Hitung status verifikasi pendaftaran secara otomatis:
    // Ditolak jika ada berkas Ditolak, atau Terverifikasi jika semua berkas wajib Valid.
    const [wajibReqs, docs] = await Promise.all([
      this.prisma.persyaratan.findMany({
        where: { isAktif: true, wajib: true },
      }),
      this.prisma.berkasPendaftar.findMany({
        where: { pendaftaranId: existing.pendaftaranId },
      }),
    ]);

    const rejectedDocs = docs.filter(
      (d) => d.statusValidasi === StatusValidasiBerkas.DITOLAK,
    );

    const statusByCode = new Map(docs.map((d) => [d.jenisBerkas, d.statusValidasi]));
    const allWajibValid =
      wajibReqs.length > 0 &&
      wajibReqs.every(
        (req) => statusByCode.get(req.kode) === StatusValidasiBerkas.VALID,
      );

    let nextStatus: StatusPendaftaran = StatusPendaftaran.MENUNGGU_VERIFIKASI;
    let nextNote: string | null = null;
    if (rejectedDocs.length > 0) {
      nextStatus = StatusPendaftaran.DITOLAK;
      nextNote = rejectedDocs
        .map((d) => d.keteranganTolak)
        .filter(Boolean)
        .join('; ');
    } else if (allWajibValid) {
      nextStatus = StatusPendaftaran.TERVERIFIKASI;
      nextNote = 'Seluruh berkas wajib dinyatakan Valid oleh panitia.';
    }

    await this.prisma.pendaftaran.update({
      where: { id: existing.pendaftaranId },
      data: {
        statusPendaftaran: nextStatus,
        catatanVerifikator: nextNote,
        verifikatorId: adminId,
      },
    });

    if (
      nextStatus === StatusPendaftaran.TERVERIFIKASI &&
      typeof this.prisma.pembayaran?.findFirst === 'function' &&
      typeof this.prisma.pembayaran?.create === 'function'
    ) {
      const existingPayment = await this.prisma.pembayaran.findFirst({
        where: { pendaftaranId: existing.pendaftaranId },
      });
      if (!existingPayment) {
        const detailCount =
          typeof this.prisma.detailPendaftaran?.count === 'function'
            ? await this.prisma.detailPendaftaran.count({
                where: { pendaftaranId: existing.pendaftaranId },
              })
            : 1;
        const year = new Date().getFullYear();
        const padded = String(existing.pendaftaranId).padStart(4, '0');
        await this.prisma.pembayaran.create({
          data: {
            pendaftaranId: existing.pendaftaranId,
            kodeInvoice: `INV-${year}-${padded}`,
            jumlahBayar: BIAYA_PER_JURUSAN * Math.max(1, detailCount),
            metodePembayaran: 'TRANSFER_VA',
            statusBayar: StatusBayar.BELUM_BAYAR,
          },
        });
      }
    }

    return {
      ...updated,
      pendaftaranStatus: nextStatus,
    };
  }

  private removeFileIfUserUpload(relativeUrl: string) {
    if (!relativeUrl.startsWith('/uploads/berkas/')) {
      return;
    }
    const cleanRel = relativeUrl.replace(/^\/uploads\//, '');
    const uploadRoot = process.env.UPLOAD_DIR || 'uploads';
    const fullPath = path.join(process.cwd(), uploadRoot, cleanRel);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
}
