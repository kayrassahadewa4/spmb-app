import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateJalurSeleksiDto,
  UpdateJalurSeleksiDto,
} from './dto/jalur-seleksi.dto';

@Injectable()
export class JalurSeleksiService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPublicActive() {
    return this.prisma.jalurSeleksi.findMany({
      where: { isAktif: true },
      include: {
        _count: {
          select: { pendaftarans: true },
        },
      },
      orderBy: { tanggalBuka: 'asc' },
    });
  }

  async findAllAdmin() {
    return this.prisma.jalurSeleksi.findMany({
      include: {
        _count: {
          select: { pendaftarans: true },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async create(dto: CreateJalurSeleksiDto) {
    const tanggalBuka = new Date(dto.tanggalBuka);
    const tanggalTutup = new Date(dto.tanggalTutup);

    if (tanggalTutup <= tanggalBuka) {
      throw new BadRequestException(
        'Tanggal tutup harus lebih lambat daripada tanggal buka.',
      );
    }

    const existing = await this.prisma.jalurSeleksi.findUnique({
      where: { kodeJalur: dto.kodeJalur.trim().toUpperCase() },
    });
    if (existing) {
      throw new ConflictException('Kode jalur sudah digunakan.');
    }

    return this.prisma.jalurSeleksi.create({
      data: {
        kodeJalur: dto.kodeJalur.trim().toUpperCase(),
        namaJalur: dto.namaJalur.trim(),
        tahunAkademik: dto.tahunAkademik.trim(),
        biayaPendaftaran: dto.biayaPendaftaran,
        tanggalBuka,
        tanggalTutup,
        isAktif: dto.isAktif ?? true,
      },
    });
  }

  async update(id: number, dto: UpdateJalurSeleksiDto) {
    const existing = await this.prisma.jalurSeleksi.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Jalur seleksi tidak ditemukan.');
    }

    const tanggalBuka = dto.tanggalBuka
      ? new Date(dto.tanggalBuka)
      : existing.tanggalBuka;
    const tanggalTutup = dto.tanggalTutup
      ? new Date(dto.tanggalTutup)
      : existing.tanggalTutup;

    if (tanggalTutup <= tanggalBuka) {
      throw new BadRequestException(
        'Tanggal tutup harus lebih lambat daripada tanggal buka.',
      );
    }

    if (dto.kodeJalur) {
      const normalizedKode = dto.kodeJalur.trim().toUpperCase();
      const dup = await this.prisma.jalurSeleksi.findFirst({
        where: { kodeJalur: normalizedKode, id: { not: id } },
      });
      if (dup) {
        throw new ConflictException('Kode jalur sudah digunakan jalur lain.');
      }
    }

    return this.prisma.jalurSeleksi.update({
      where: { id },
      data: {
        ...(dto.kodeJalur
          ? { kodeJalur: dto.kodeJalur.trim().toUpperCase() }
          : {}),
        ...(dto.namaJalur ? { namaJalur: dto.namaJalur.trim() } : {}),
        ...(dto.tahunAkademik
          ? { tahunAkademik: dto.tahunAkademik.trim() }
          : {}),
        ...(dto.biayaPendaftaran !== undefined
          ? { biayaPendaftaran: dto.biayaPendaftaran }
          : {}),
        tanggalBuka,
        tanggalTutup,
        ...(dto.isAktif !== undefined ? { isAktif: dto.isAktif } : {}),
      },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.jalurSeleksi.findUnique({
      where: { id },
      include: { _count: { select: { pendaftarans: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Jalur seleksi tidak ditemukan.');
    }
    if (existing._count.pendaftarans > 0) {
      throw new BadRequestException(
        'Jalur seleksi yang sudah memiliki pendaftar tidak dapat dihapus. Nonaktifkan status aktifnya saja.',
      );
    }

    await this.prisma.jalurSeleksi.delete({ where: { id } });
    return { message: 'Jalur seleksi berhasil dihapus.' };
  }
}
