import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StatusDaftarUlang, StatusKelulusan } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProgramStudiDto,
  UpdateProgramStudiDto,
} from './dto/program-studi.dto';

const STOP_WORDS = new Set([
  'dan',
  'atau',
  'yang',
  'dengan',
  'untuk',
  'pada',
  'di',
  'ke',
  'dari',
  'dalam',
  'serta',
  'smk',
  'siswa',
  'peserta',
  'didik',
  'lulusan',
  'tunas',
  'media',
  'jurusan',
  'konsentrasi',
  'keahlian',
]);

function extractTokens(raw: string): Set<string> {
  const words = raw
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

@Injectable()
export class ProgramStudiService {
  constructor(private readonly prisma: PrismaService) {}

  private async attachQuotaStats<
    T extends {
      id: number;
      kuota: number;
      _count: { pendaftarans: number; detailPendaftarans?: number };
    },
  >(prodis: T[]) {
    if (prodis.length === 0) return [];
    const lulusCounts = await this.prisma.pendaftaran.groupBy({
      by: ['prodiId'],
      where: {
        prodiId: { in: prodis.map((p) => p.id) },
        statusKelulusan: StatusKelulusan.LULUS,
        statusDaftarUlang: { not: StatusDaftarUlang.MENGUNDURKAN_DIRI },
      },
      _count: { _all: true },
    });
    const lulusMap = new Map(
      lulusCounts.map((row) => [row.prodiId, row._count._all]),
    );

    return prodis.map((prodi) => {
      const terisiLulus = lulusMap.get(prodi.id) ?? 0;
      return {
        ...prodi,
        totalPeminat: Math.max(
          prodi._count.pendaftarans,
          prodi._count.detailPendaftarans ?? 0,
        ),
        terisiLulus,
        sisaKuota: Math.max(0, prodi.kuota - terisiLulus),
      };
    });
  }

  async findAllPublicActive() {
    const prodis = await this.prisma.programStudi.findMany({
      where: { isAktif: true },
      include: {
        _count: {
          select: { pendaftarans: true, detailPendaftarans: true },
        },
      },
      orderBy: [{ fakultas: 'asc' }, { namaProdi: 'asc' }],
    });

    return this.attachQuotaStats(prodis);
  }

  async findOneDetailWithRecommendations(id: number) {
    const allActive = await this.findAllPublicActive();
    const target = allActive.find((item) => item.id === id);
    if (!target) {
      throw new NotFoundException('Jurusan SMK tidak ditemukan atau sedang nonaktif.');
    }

    const targetInterestTokens = extractTokens(target.kataKunciMinat || '');
    const targetTextTokens = extractTokens(
      `${target.namaProdi} ${target.fakultas} ${target.deskripsi || ''}`,
    );

    const others = allActive.filter((item) => item.id !== id);
    const scored = others.map((candidate) => {
      const candInterestTokens = extractTokens(candidate.kataKunciMinat || '');
      const candTextTokens = extractTokens(
        `${candidate.namaProdi} ${candidate.fakultas} ${candidate.deskripsi || ''}`,
      );

      const matchedInterest: string[] = [];
      for (const token of targetInterestTokens) {
        if (candInterestTokens.has(token)) {
          matchedInterest.push(token);
        }
      }

      const matchedText: string[] = [];
      for (const token of targetTextTokens) {
        if (candTextTokens.has(token) && !matchedInterest.includes(token)) {
          matchedText.push(token);
        }
      }

      const unionInterest = new Set([
        ...targetInterestTokens,
        ...candInterestTokens,
      ]).size;
      const interestRatio =
        unionInterest > 0 ? matchedInterest.length / unionInterest : 0;

      const unionAll = new Set([...targetTextTokens, ...candTextTokens]).size;
      const textRatio = unionAll > 0 ? matchedText.length / unionAll : 0;

      const rawScore = matchedInterest.length * 3 + matchedText.length;
      const similarityPercent = Math.min(
        98,
        Math.max(25, Math.round((interestRatio * 0.72 + textRatio * 0.28) * 100)),
      );

      return {
        candidate,
        rawScore,
        similarityPercent,
        matchedKeywords: [...matchedInterest, ...matchedText].slice(0, 5),
      };
    });

    scored.sort((a, b) => {
      if (b.rawScore !== a.rawScore) return b.rawScore - a.rawScore;
      return b.similarityPercent - a.similarityPercent;
    });

    return {
      jurusan: target,
      rekomendasi: scored.slice(0, 2).map((item) => ({
        ...item.candidate,
        skorKecocokan: item.rawScore,
        persenKecocokan: item.similarityPercent,
        kataKunciCocok: item.matchedKeywords,
      })),
    };
  }

  async findAllAdmin() {
    const prodis = await this.prisma.programStudi.findMany({
      include: {
        _count: {
          select: { pendaftarans: true, detailPendaftarans: true },
        },
      },
      orderBy: { id: 'desc' },
    });

    return this.attachQuotaStats(prodis);
  }

  async create(dto: CreateProgramStudiDto) {
    const normalizedKode = dto.kodeProdi.trim().toUpperCase();
    const existing = await this.prisma.programStudi.findUnique({
      where: { kodeProdi: normalizedKode },
    });
    if (existing) {
      throw new ConflictException('Kode jurusan sudah terdaftar.');
    }

    return this.prisma.programStudi.create({
      data: {
        kodeProdi: normalizedKode,
        namaProdi: dto.namaProdi.trim(),
        jenjang: dto.jenjang.trim().toUpperCase(),
        fakultas: dto.fakultas.trim(),
        kuota: dto.kuota,
        deskripsi: dto.deskripsi?.trim() || '',
        fotoUrl: dto.fotoUrl?.trim() || null,
        videoUrl: dto.videoUrl?.trim() || null,
        kataKunciMinat: dto.kataKunciMinat?.trim() || '',
        isAktif: dto.isAktif ?? true,
      },
    });
  }

  async update(id: number, dto: UpdateProgramStudiDto) {
    const existing = await this.prisma.programStudi.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Jurusan SMK tidak ditemukan.');
    }

    if (dto.kodeProdi) {
      const normalizedKode = dto.kodeProdi.trim().toUpperCase();
      const dup = await this.prisma.programStudi.findFirst({
        where: { kodeProdi: normalizedKode, id: { not: id } },
      });
      if (dup) {
        throw new ConflictException('Kode jurusan sudah digunakan.');
      }
    }

    return this.prisma.programStudi.update({
      where: { id },
      data: {
        ...(dto.kodeProdi
          ? { kodeProdi: dto.kodeProdi.trim().toUpperCase() }
          : {}),
        ...(dto.namaProdi ? { namaProdi: dto.namaProdi.trim() } : {}),
        ...(dto.jenjang ? { jenjang: dto.jenjang.trim().toUpperCase() } : {}),
        ...(dto.fakultas ? { fakultas: dto.fakultas.trim() } : {}),
        ...(dto.kuota !== undefined ? { kuota: dto.kuota } : {}),
        ...(dto.deskripsi !== undefined ? { deskripsi: dto.deskripsi.trim() } : {}),
        ...(dto.fotoUrl !== undefined ? { fotoUrl: dto.fotoUrl.trim() || null } : {}),
        ...(dto.videoUrl !== undefined ? { videoUrl: dto.videoUrl.trim() || null } : {}),
        ...(dto.kataKunciMinat !== undefined
          ? { kataKunciMinat: dto.kataKunciMinat.trim() }
          : {}),
        ...(dto.isAktif !== undefined ? { isAktif: dto.isAktif } : {}),
      },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.programStudi.findUnique({
      where: { id },
      include: {
        _count: { select: { pendaftarans: true, detailPendaftarans: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException('Jurusan SMK tidak ditemukan.');
    }
    if (
      existing._count.pendaftarans > 0 ||
      existing._count.detailPendaftarans > 0
    ) {
      throw new BadRequestException(
        'Jurusan yang sudah memiliki pendaftaran tidak dapat dihapus. Nonaktifkan status aktifnya saja.',
      );
    }

    await this.prisma.programStudi.delete({ where: { id } });
    return { message: 'Jurusan SMK berhasil dihapus.' };
  }
}
