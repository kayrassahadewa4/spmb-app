import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
} from '@prisma/client';
import { BOBOT_NILAI, hitungNilaiAkhir } from '../common/constants/spmb.constants';
import { PrismaService } from '../prisma/prisma.service';
import {
  BatchKelulusanDto,
  FilterNilaiDto,
  PromosiCadanganDto,
  UpsertNilaiSeleksiDto,
} from './dto/nilai-seleksi.dto';

@Injectable()
export class NilaiSeleksiService {
  constructor(private readonly prisma: PrismaService) {}

  getBobot() {
    return BOBOT_NILAI;
  }

  async findAllForGrading(filter: FilterNilaiDto) {
    const search = filter.search?.trim();

    const rows = await this.prisma.pendaftaran.findMany({
      where: {
        statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
        ...(filter.prodiId ? { prodiId: filter.prodiId } : {}),
        ...(filter.jalurId ? { jalurId: filter.jalurId } : {}),
        ...(search
          ? {
              OR: [
                { noPendaftaran: { contains: search, mode: 'insensitive' } },
                {
                  pendaftar: {
                    namaLengkap: { contains: search, mode: 'insensitive' },
                  },
                },
                { pendaftar: { nisn: { contains: search } } },
              ],
            }
          : {}),
      },
      include: {
        pendaftar: {
          select: {
            id: true,
            namaLengkap: true,
            nisn: true,
            asalSekolah: true,
          },
        },
        jalur: true,
        prodi: true,
        nilaiSeleksi: true,
      },
    });

    return rows.sort((a, b) => {
      const scoreA = a.nilaiSeleksi ? Number(a.nilaiSeleksi.nilaiAkhir) : -1;
      const scoreB = b.nilaiSeleksi ? Number(b.nilaiSeleksi.nilaiAkhir) : -1;
      return scoreB - scoreA;
    });
  }

  async upsertNilai(pendaftaranId: number, dto: UpsertNilaiSeleksiDto) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id: pendaftaranId },
    });
    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }
    if (pendaftaran.statusPendaftaran !== StatusPendaftaran.TERVERIFIKASI) {
      throw new BadRequestException(
        'Nilai seleksi hanya dapat diisi untuk pendaftar yang sudah TERVERIFIKASI.',
      );
    }

    const nilaiAkhir = hitungNilaiAkhir(
      dto.nilaiRapor,
      dto.nilaiUjianCbt,
      dto.nilaiWawancara,
    );

    return this.prisma.nilaiSeleksi.upsert({
      where: { pendaftaranId },
      update: {
        nilaiRapor: dto.nilaiRapor,
        nilaiUjianCbt: dto.nilaiUjianCbt,
        nilaiWawancara: dto.nilaiWawancara,
        nilaiAkhir,
        catatanPenguji: dto.catatanPenguji?.trim() || null,
      },
      create: {
        pendaftaranId,
        nilaiRapor: dto.nilaiRapor,
        nilaiUjianCbt: dto.nilaiUjianCbt,
        nilaiWawancara: dto.nilaiWawancara,
        nilaiAkhir,
        catatanPenguji: dto.catatanPenguji?.trim() || null,
      },
    });
  }

  async batchAutoRankKelulusan(adminId: number, dto: BatchKelulusanDto) {
    const prodi = await this.prisma.programStudi.findUnique({
      where: { id: dto.prodiId },
    });
    if (!prodi) {
      throw new NotFoundException('Jurusan SMK tidak ditemukan.');
    }

    const candidates = await this.prisma.pendaftaran.findMany({
      where: {
        prodiId: dto.prodiId,
        statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
        statusDaftarUlang: { not: StatusDaftarUlang.MENGUNDURKAN_DIRI },
        nilaiSeleksi: { isNot: null },
      },
      include: {
        nilaiSeleksi: true,
      },
    });

    if (candidates.length === 0) {
      throw new BadRequestException(
        'Belum ada calon siswa terverifikasi dengan nilai seleksi pada jurusan ini.',
      );
    }

    const sorted = [...candidates].sort(
      (a, b) =>
        Number(b.nilaiSeleksi?.nilaiAkhir ?? 0) -
        Number(a.nilaiSeleksi?.nilaiAkhir ?? 0),
    );

    const cadanganLimit = dto.cadanganLimit ?? 0;

    return this.prisma.$transaction(async (tx) => {
      const lulusIds: number[] = [];
      const cadanganIds: number[] = [];
      const tidakLulusIds: number[] = [];

      for (let idx = 0; idx < sorted.length; idx++) {
        const candidateId = sorted[idx].id;
        if (idx < prodi.kuota) {
          lulusIds.push(candidateId);
        } else if (idx < prodi.kuota + cadanganLimit) {
          cadanganIds.push(candidateId);
        } else {
          tidakLulusIds.push(candidateId);
        }
      }

      const batches: Array<{ ids: number[]; status: StatusKelulusan }> = [
        { ids: lulusIds, status: StatusKelulusan.LULUS },
        { ids: cadanganIds, status: StatusKelulusan.CADANGAN },
        { ids: tidakLulusIds, status: StatusKelulusan.TIDAK_LULUS },
      ];

      for (const batch of batches) {
        if (batch.ids.length === 0) continue;
        await tx.pendaftaran.updateMany({
          where: { id: { in: batch.ids } },
          data: {
            statusKelulusan: batch.status,
            verifikatorId: adminId,
          },
        });
      }

      return {
        message: `Penetapan kelulusan otomatis untuk ${prodi.namaProdi} selesai.`,
        totalKandidatDinilai: sorted.length,
        kuotaProdi: prodi.kuota,
        lulusCount: lulusIds.length,
        cadanganCount: cadanganIds.length,
        tidakLulusCount: tidakLulusIds.length,
      };
    });
  }

  async promosiCadangan(adminId: number, dto: PromosiCadanganDto) {
    const prodi = await this.prisma.programStudi.findUnique({
      where: { id: dto.prodiId },
    });
    if (!prodi) {
      throw new NotFoundException('Jurusan SMK tidak ditemukan.');
    }

    const [occupiedSeats, cadanganList] = await Promise.all([
      this.prisma.pendaftaran.count({
        where: {
          prodiId: dto.prodiId,
          statusKelulusan: StatusKelulusan.LULUS,
          statusDaftarUlang: { not: StatusDaftarUlang.MENGUNDURKAN_DIRI },
        },
      }),
      this.prisma.pendaftaran.findMany({
        where: {
          prodiId: dto.prodiId,
          statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
          statusKelulusan: StatusKelulusan.CADANGAN,
        },
        include: {
          pendaftar: { select: { namaLengkap: true } },
          nilaiSeleksi: true,
        },
        orderBy: { tanggalDaftar: 'asc' },
      }),
    ]);

    const sisaKuota = Math.max(0, prodi.kuota - occupiedSeats);
    if (sisaKuota <= 0) {
      throw new BadRequestException(
        `Kuota jurusan ${prodi.namaProdi} (${prodi.kuota} kursi) masih penuh terisi.`,
      );
    }

    if (cadanganList.length === 0) {
      throw new BadRequestException(
        `Tidak ada peserta berstatus CADANGAN pada jurusan ${prodi.namaProdi}.`,
      );
    }

    const sortedCadangan = [...cadanganList].sort(
      (a, b) =>
        Number(b.nilaiSeleksi?.nilaiAkhir ?? 0) -
        Number(a.nilaiSeleksi?.nilaiAkhir ?? 0),
    );
    const toPromote = sortedCadangan.slice(0, sisaKuota);

    await this.prisma.$transaction(
      toPromote.map((item) =>
        this.prisma.pendaftaran.update({
          where: { id: item.id },
          data: {
            statusKelulusan: StatusKelulusan.LULUS,
            statusDaftarUlang: StatusDaftarUlang.BELUM_DAFTAR_ULANG,
            verifikatorId: adminId,
            catatanVerifikator:
              item.catatanVerifikator ||
              `Dipromosikan dari daftar cadangan ${prodi.kodeProdi}.`,
          },
        }),
      ),
    );

    return {
      message: `${toPromote.length} peserta cadangan berhasil dipromosikan menjadi LULUS pada ${prodi.namaProdi}.`,
      prodiNama: prodi.namaProdi,
      sisaKuotaSebelumnya: sisaKuota,
      dipromosikanCount: toPromote.length,
      sisaCadangan: cadanganList.length - toPromote.length,
      promotedStudents: toPromote.map((item) => ({
        id: item.id,
        noPendaftaran: item.noPendaftaran,
        namaLengkap: item.pendaftar.namaLengkap,
        nilaiAkhir: Number(item.nilaiSeleksi?.nilaiAkhir ?? 0),
      })),
    };
  }
}
