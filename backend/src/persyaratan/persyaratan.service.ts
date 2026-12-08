import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePersyaratanDto, UpdatePersyaratanDto } from './dto/persyaratan.dto';

function normalizeFormats(raw?: string): string {
  const cleaned = (raw || 'pdf,jpg,jpeg,png,webp')
    .split(',')
    .map((f) => f.trim().toLowerCase().replace(/^\./, ''))
    .filter(Boolean);
  const unique = Array.from(new Set(cleaned));
  if (unique.length === 0) {
    throw new BadRequestException('Format berkas yang diizinkan minimal 1 ekstensi.');
  }
  return unique.join(',');
}

function normalizeKode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

@Injectable()
export class PersyaratanService {
  constructor(private readonly prisma: PrismaService) {}

  findAllActive() {
    return this.prisma.persyaratan.findMany({
      where: { isAktif: true },
      orderBy: [{ urutan: 'asc' }, { id: 'asc' }],
    });
  }

  findAllAdmin() {
    return this.prisma.persyaratan.findMany({
      include: {
        _count: { select: { berkas: true } },
      },
      orderBy: [{ urutan: 'asc' }, { id: 'asc' }],
    });
  }

  async create(dto: CreatePersyaratanDto) {
    const kode = normalizeKode(dto.kode);
    if (!kode) {
      throw new BadRequestException('Kode persyaratan tidak valid.');
    }

    const existing = await this.prisma.persyaratan.findUnique({ where: { kode } });
    if (existing) {
      throw new ConflictException(`Kode persyaratan ${kode} sudah digunakan.`);
    }

    return this.prisma.persyaratan.create({
      data: {
        kode,
        nama: dto.nama.trim(),
        deskripsi: dto.deskripsi.trim(),
        wajib: dto.wajib ?? true,
        formatDiizinkan: normalizeFormats(dto.formatDiizinkan),
        ukuranMaksimalKb: dto.ukuranMaksimalKb ?? 5120,
        urutan: dto.urutan ?? 1,
        isAktif: dto.isAktif ?? true,
      },
    });
  }

  async update(id: number, dto: UpdatePersyaratanDto) {
    const existing = await this.prisma.persyaratan.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Data persyaratan tidak ditemukan.');
    }

    let kode = existing.kode;
    if (dto.kode !== undefined) {
      kode = normalizeKode(dto.kode);
      if (!kode) {
        throw new BadRequestException('Kode persyaratan tidak valid.');
      }
      if (kode !== existing.kode) {
        const conflict = await this.prisma.persyaratan.findUnique({ where: { kode } });
        if (conflict) {
          throw new ConflictException(`Kode persyaratan ${kode} sudah digunakan.`);
        }
      }
    }

    return this.prisma.persyaratan.update({
      where: { id },
      data: {
        kode,
        ...(dto.nama !== undefined ? { nama: dto.nama.trim() } : {}),
        ...(dto.deskripsi !== undefined ? { deskripsi: dto.deskripsi.trim() } : {}),
        ...(dto.wajib !== undefined ? { wajib: dto.wajib } : {}),
        ...(dto.formatDiizinkan !== undefined
          ? { formatDiizinkan: normalizeFormats(dto.formatDiizinkan) }
          : {}),
        ...(dto.ukuranMaksimalKb !== undefined
          ? { ukuranMaksimalKb: dto.ukuranMaksimalKb }
          : {}),
        ...(dto.urutan !== undefined ? { urutan: dto.urutan } : {}),
        ...(dto.isAktif !== undefined ? { isAktif: dto.isAktif } : {}),
      },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.persyaratan.findUnique({
      where: { id },
      include: { _count: { select: { berkas: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Data persyaratan tidak ditemukan.');
    }
    if (existing._count.berkas > 0) {
      throw new BadRequestException(
        'Persyaratan ini sudah memiliki dokumen unggahan peserta. Nonaktifkan saja bila tidak lagi dipakai.',
      );
    }
    await this.prisma.persyaratan.delete({ where: { id } });
    return { message: 'Persyaratan berhasil dihapus.' };
  }
}
