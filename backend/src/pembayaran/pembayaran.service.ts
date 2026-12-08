import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StatusBayar, StatusPendaftaran } from '@prisma/client';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  EPAYMENT_TIMEOUT_MS,
  METODE_PEMBAYARAN_LIST,
} from '../common/constants/spmb.constants';
import { PrismaService } from '../prisma/prisma.service';
import {
  FilterPembayaranDto,
  VerifyPembayaranDto,
} from './dto/pembayaran.dto';

const PEMBAYARAN_INCLUDE = {
  pendaftaran: {
    include: {
      pendaftar: {
        select: {
          namaLengkap: true,
          nik: true,
          nisn: true,
          asalSekolah: true,
        },
      },
      jalur: true,
      prodi: true,
      detailPendaftarans: {
        include: { prodi: true },
        orderBy: { pilihanKe: 'asc' as const },
      },
      berkas: {
        include: { persyaratan: true },
        orderBy: { id: 'asc' as const },
      },
    },
  },
};

@Injectable()
export class PembayaranService {
  constructor(private readonly prisma: PrismaService) {}

  getMetodeList() {
    return METODE_PEMBAYARAN_LIST;
  }

  async findMine(userId: number) {
    const pendaftar = await this.prisma.pendaftar.findUnique({
      where: { userId },
    });
    if (!pendaftar) {
      return [];
    }

    const invoices = await this.prisma.pembayaran.findMany({
      where: {
        pendaftaran: {
          pendaftarId: pendaftar.id,
          statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
        },
      },
      include: PEMBAYARAN_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    // Auto-expire only active BELUM_BAYAR sessions whose deadline passed
    const now = new Date();
    for (const inv of invoices) {
      if (
        inv.statusBayar === StatusBayar.BELUM_BAYAR &&
        inv.expiredAt &&
        now > inv.expiredAt
      ) {
        const updated = await this.prisma.pembayaran.update({
          where: { id: inv.id },
          data: { statusBayar: StatusBayar.GAGAL },
          include: PEMBAYARAN_INCLUDE,
        });
        Object.assign(inv, updated);
      }
    }

    return invoices;
  }

  private async getAuthorizedVerifiedInvoice(id: number, userId: number) {
    const pembayaran = await this.prisma.pembayaran.findUnique({
      where: { id },
      include: {
        pendaftaran: {
          include: { pendaftar: true },
        },
      },
    });

    if (!pembayaran) {
      throw new NotFoundException('Invoice pembayaran tidak ditemukan.');
    }

    if (pembayaran.pendaftaran.pendaftar.userId !== userId) {
      throw new ForbiddenException('Anda tidak berhak mengubah invoice ini.');
    }

    if (
      pembayaran.pendaftaran.statusPendaftaran !==
      StatusPendaftaran.TERVERIFIKASI
    ) {
      throw new BadRequestException(
        'Pembayaran ditolak: status verifikasi pendaftaran Anda belum Terverifikasi.',
      );
    }

    return pembayaran;
  }

  async startEPaymentSession(
    id: number,
    userId: number,
    metodePembayaran?: string,
  ) {
    const pembayaran = await this.getAuthorizedVerifiedInvoice(id, userId);

    if (
      pembayaran.statusBayar === StatusBayar.LUNAS ||
      pembayaran.statusBayar === StatusBayar.MENUNGGU_KONFIRMASI
    ) {
      return this.prisma.pembayaran.findUnique({
        where: { id },
        include: PEMBAYARAN_INCLUDE,
      });
    }

    if (
      pembayaran.statusBayar === StatusBayar.GAGAL ||
      pembayaran.statusBayar === StatusBayar.DITOLAK
    ) {
      throw new BadRequestException(
        'Sesi pembayaran sebelumnya sudah berakhir atau ditolak. Klik Ajukan Ulang Pembayaran untuk memulai sesi 10 menit baru.',
      );
    }

    const now = new Date();
    if (pembayaran.expiredAt && now > pembayaran.expiredAt) {
      return this.prisma.pembayaran.update({
        where: { id },
        data: { statusBayar: StatusBayar.GAGAL },
        include: PEMBAYARAN_INCLUDE,
      });
    }

    const nextExpiredAt =
      pembayaran.expiredAt ?? new Date(now.getTime() + EPAYMENT_TIMEOUT_MS);

    return this.prisma.pembayaran.update({
      where: { id },
      data: {
        statusBayar: StatusBayar.BELUM_BAYAR,
        expiredAt: nextExpiredAt,
        ...(metodePembayaran ? { metodePembayaran } : {}),
      },
      include: PEMBAYARAN_INCLUDE,
    });
  }

  async confirmEPayment(
    id: number,
    userId: number,
    metodePembayaran?: string,
  ) {
    const pembayaran = await this.getAuthorizedVerifiedInvoice(id, userId);

    if (pembayaran.statusBayar === StatusBayar.LUNAS) {
      throw new BadRequestException('Tagihan ini sudah berstatus Sukses / Lunas.');
    }

    if (pembayaran.statusBayar === StatusBayar.MENUNGGU_KONFIRMASI) {
      throw new BadRequestException(
        'Pengajuan pembayaran Anda sudah terkirim dan sedang menunggu konfirmasi Admin.',
      );
    }

    if (pembayaran.statusBayar === StatusBayar.GAGAL) {
      throw new BadRequestException(
        'Waktu pembayaran telah habis dan status telah menjadi Gagal. Silakan mulai ulang sesi pembayaran.',
      );
    }

    const now = new Date();
    if (
      pembayaran.statusBayar === StatusBayar.BELUM_BAYAR &&
      pembayaran.expiredAt &&
      now > pembayaran.expiredAt
    ) {
      await this.prisma.pembayaran.update({
        where: { id },
        data: { statusBayar: StatusBayar.GAGAL },
      });
      throw new BadRequestException(
        'Batas waktu pembayaran 10 menit telah habis. Status pembayaran berubah menjadi Gagal.',
      );
    }

    return this.prisma.pembayaran.update({
      where: { id },
      data: {
        statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
        waktuBayar: now,
        expiredAt: null,
        ...(metodePembayaran ? { metodePembayaran } : {}),
      },
      include: PEMBAYARAN_INCLUDE,
    });
  }

  async markTimeoutGagal(id: number, userId: number) {
    const pembayaran = await this.getAuthorizedVerifiedInvoice(id, userId);
    if (pembayaran.statusBayar === StatusBayar.LUNAS) {
      throw new BadRequestException('Pembayaran sudah berstatus Sukses / Lunas.');
    }
    if (pembayaran.statusBayar === StatusBayar.MENUNGGU_KONFIRMASI) {
      throw new BadRequestException(
        'Pembayaran sudah diajukan dan sedang menunggu konfirmasi Admin.',
      );
    }

    return this.prisma.pembayaran.update({
      where: { id },
      data: { statusBayar: StatusBayar.GAGAL },
      include: PEMBAYARAN_INCLUDE,
    });
  }

  async resetEPaymentTimer(id: number, userId: number) {
    const pembayaran = await this.getAuthorizedVerifiedInvoice(id, userId);
    if (pembayaran.statusBayar === StatusBayar.LUNAS) {
      throw new BadRequestException('Pembayaran sudah berstatus Sukses / Lunas.');
    }

    const newExpiredAt = new Date(Date.now() + EPAYMENT_TIMEOUT_MS);
    return this.prisma.pembayaran.update({
      where: { id },
      data: {
        statusBayar: StatusBayar.BELUM_BAYAR,
        expiredAt: newExpiredAt,
        waktuBayar: null,
      },
      include: PEMBAYARAN_INCLUDE,
    });
  }

  async uploadBuktiBayar(
    id: number,
    userId: number,
    metodePembayaran: string,
    file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File bukti pembayaran wajib diunggah.');
    }

    let pembayaran;
    try {
      pembayaran = await this.getAuthorizedVerifiedInvoice(id, userId);
    } catch (error) {
      this.removeOldFile(`/uploads/pembayaran/${file.filename}`);
      throw error;
    }

    if (pembayaran.statusBayar === StatusBayar.LUNAS) {
      this.removeOldFile(`/uploads/pembayaran/${file.filename}`);
      throw new BadRequestException('Tagihan ini sudah berstatus LUNAS.');
    }

    const newPath = `/uploads/pembayaran/${file.filename}`;
    const updated = await this.prisma.pembayaran.update({
      where: { id },
      data: {
        metodePembayaran,
        buktiBayarPath: newPath,
        statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
        waktuBayar: new Date(),
        expiredAt: null,
      },
      include: PEMBAYARAN_INCLUDE,
    });

    if (pembayaran.buktiBayarPath) {
      this.removeOldFile(pembayaran.buktiBayarPath);
    }

    return updated;
  }

  async findAllAdmin(filter: FilterPembayaranDto) {
    const search = filter.search?.trim();

    return this.prisma.pembayaran.findMany({
      where: {
        pendaftaran: {
          statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
        },
        ...(filter.statusBayar ? { statusBayar: filter.statusBayar } : {}),
        ...(search
          ? {
              OR: [
                { kodeInvoice: { contains: search, mode: 'insensitive' } },
                {
                  pendaftaran: {
                    noPendaftaran: { contains: search, mode: 'insensitive' },
                  },
                },
                {
                  pendaftaran: {
                    pendaftar: {
                      namaLengkap: { contains: search, mode: 'insensitive' },
                    },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        pendaftaran: {
          include: {
            pendaftar: {
              select: {
                id: true,
                namaLengkap: true,
                nisn: true,
                noHp: true,
              },
            },
            jalur: true,
            prodi: true,
            detailPendaftarans: {
              include: { prodi: true },
              orderBy: { pilihanKe: 'asc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async verifyByAdmin(id: number, dto: VerifyPembayaranDto) {
    const pembayaran = await this.prisma.pembayaran.findUnique({
      where: { id },
      include: { pendaftaran: true },
    });
    if (!pembayaran) {
      throw new NotFoundException('Data pembayaran tidak ditemukan.');
    }

    if (
      dto.statusBayar === StatusBayar.LUNAS &&
      pembayaran.pendaftaran.statusPendaftaran !== StatusPendaftaran.TERVERIFIKASI
    ) {
      throw new BadRequestException(
        'Pembayaran tidak dapat disahkan sebelum pendaftaran berstatus TERVERIFIKASI.',
      );
    }

    if (
      (dto.statusBayar === StatusBayar.LUNAS ||
        dto.statusBayar === StatusBayar.DITOLAK) &&
      pembayaran.statusBayar !== StatusBayar.MENUNGGU_KONFIRMASI
    ) {
      throw new BadRequestException(
        'Pendaftar belum mengajukan pembayaran. Konfirmasi hanya dapat dilakukan setelah pendaftar mengajukan pembayaran.',
      );
    }

    if (
      dto.statusBayar !== StatusBayar.LUNAS &&
      dto.statusBayar !== StatusBayar.DITOLAK &&
      dto.statusBayar !== StatusBayar.GAGAL
    ) {
      throw new BadRequestException(
        'Status verifikasi pembayaran hanya dapat diatur ke LUNAS, DITOLAK, atau GAGAL.',
      );
    }

    return this.prisma.pembayaran.update({
      where: { id },
      data: {
        statusBayar: dto.statusBayar,
        waktuBayar: pembayaran.waktuBayar ?? new Date(),
        expiredAt: null,
      },
      include: PEMBAYARAN_INCLUDE,
    });
  }

  private removeOldFile(relativeUrl: string) {
    if (!relativeUrl.startsWith('/uploads/pembayaran/')) {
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
