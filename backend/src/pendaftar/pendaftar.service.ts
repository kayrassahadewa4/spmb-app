import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertPendaftarDto } from './dto/pendaftar.dto';

@Injectable()
export class PendaftarService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyProfile(userId: number) {
    return this.prisma.pendaftar.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });
  }

  async upsertMyProfile(userId: number, dto: UpsertPendaftarDto) {
    const existingByUser = await this.prisma.pendaftar.findUnique({
      where: { userId },
    });

    const duplicateNik = await this.prisma.pendaftar.findFirst({
      where: {
        nik: dto.nik,
        ...(existingByUser ? { id: { not: existingByUser.id } } : {}),
      },
    });
    if (duplicateNik) {
      throw new ConflictException('NIK sudah terdaftar pada akun pendaftar lain.');
    }

    const duplicateNisn = await this.prisma.pendaftar.findFirst({
      where: {
        nisn: dto.nisn,
        ...(existingByUser ? { id: { not: existingByUser.id } } : {}),
      },
    });
    if (duplicateNisn) {
      throw new ConflictException('NISN sudah terdaftar pada akun pendaftar lain.');
    }

    const data = {
      nik: dto.nik.trim(),
      nisn: dto.nisn.trim(),
      namaLengkap: dto.namaLengkap.trim(),
      jenisKelamin: dto.jenisKelamin,
      tempatLahir: dto.tempatLahir.trim(),
      tanggalLahir: new Date(dto.tanggalLahir),
      agama: dto.agama.trim(),
      noHp: dto.noHp.trim(),
      alamat: dto.alamat.trim(),
      asalSekolah: dto.asalSekolah.trim(),
      jurusanSekolah: dto.jurusanSekolah.trim(),
      tahunLulus: dto.tahunLulus,
      namaAyah: dto.namaAyah.trim(),
      namaIbu: dto.namaIbu.trim(),
      pekerjaanOrtu: dto.pekerjaanOrtu.trim(),
    };

    if (existingByUser) {
      return this.prisma.pendaftar.update({
        where: { userId },
        data,
      });
    }

    return this.prisma.pendaftar.create({
      data: {
        userId,
        ...data,
      },
    });
  }

  async findAll(search?: string) {
    return this.prisma.pendaftar.findMany({
      where: search
        ? {
            OR: [
              { namaLengkap: { contains: search, mode: 'insensitive' } },
              { nik: { contains: search } },
              { nisn: { contains: search } },
              { asalSekolah: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isActive: true,
          },
        },
        pendaftarans: {
          select: {
            id: true,
            noPendaftaran: true,
            statusPendaftaran: true,
            statusKelulusan: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const pendaftar = await this.prisma.pendaftar.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isActive: true,
            createdAt: true,
          },
        },
        pendaftarans: {
          include: {
            jalur: true,
            prodi: true,
          },
        },
      },
    });

    if (!pendaftar) {
      throw new NotFoundException('Data pendaftar tidak ditemukan.');
    }

    return pendaftar;
  }
}
