import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import {
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
} from '@prisma/client';
import { hitungNilaiAkhir } from '../common/constants/spmb.constants';
import { PrismaService } from '../prisma/prisma.service';
import { NilaiSeleksiService } from './nilai-seleksi.service';

describe('NilaiSeleksiService', () => {
  let service: NilaiSeleksiService;

  const mockPrisma = {
    pendaftaran: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    programStudi: {
      findUnique: jest.fn(),
    },
    nilaiSeleksi: {
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NilaiSeleksiService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<NilaiSeleksiService>(NilaiSeleksiService);
  });

  it('menghitung nilai akhir berbobot dengan presisi 2 desimal (30% rapor + 45% CBT + 25% wawancara)', () => {
    expect(hitungNilaiAkhir(90, 80, 100)).toBe(88);
    expect(hitungNilaiAkhir(92.5, 88, 90)).toBe(89.85);
  });

  it('menolak input nilai jika status pendaftaran belum TERVERIFIKASI', async () => {
    mockPrisma.pendaftaran.findUnique.mockResolvedValue({
      id: 1,
      statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI,
    });

    await expect(
      service.upsertNilai(1, {
        nilaiRapor: 85,
        nilaiUjianCbt: 80,
        nilaiWawancara: 90,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('menyimpan nilai seleksi dan nilaiAkhir yang dihitung otomatis', async () => {
    mockPrisma.pendaftaran.findUnique.mockResolvedValue({
      id: 2,
      statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
    });
    mockPrisma.nilaiSeleksi.upsert.mockImplementation(async ({ create }) => create);

    const res = await service.upsertNilai(2, {
      nilaiRapor: 90,
      nilaiUjianCbt: 80,
      nilaiWawancara: 84,
      catatanPenguji: 'Baik',
    });

    expect(res.nilaiAkhir).toBe(84);
    expect(mockPrisma.nilaiSeleksi.upsert).toHaveBeenCalledTimes(1);
  });

  it('menetapkan kelulusan otomatis sesuai peringkat nilai dan kuota prodi', async () => {
    mockPrisma.programStudi.findUnique.mockResolvedValue({
      id: 10,
      namaProdi: 'Teknik Informatika',
      kuota: 1,
    });
    mockPrisma.pendaftaran.findMany.mockResolvedValue([
      { id: 101, nilaiSeleksi: { nilaiAkhir: 75 } },
      { id: 102, nilaiSeleksi: { nilaiAkhir: 92 } },
      { id: 103, nilaiSeleksi: { nilaiAkhir: 83 } },
    ]);

    const batchUpdates: Array<{ ids: number[]; statusKelulusan: StatusKelulusan }> = [];
    mockPrisma.$transaction.mockImplementation(async (cb) => {
      const tx = {
        pendaftaran: {
          updateMany: jest.fn(async ({ where, data }) => {
            batchUpdates.push({
              ids: where.id.in,
              statusKelulusan: data.statusKelulusan,
            });
            return { count: where.id.in.length };
          }),
        },
      };
      return cb(tx);
    });

    const result = await service.batchAutoRankKelulusan(1, {
      prodiId: 10,
      cadanganLimit: 1,
    });

    expect(result.lulusCount).toBe(1);
    expect(result.cadanganCount).toBe(1);
    expect(result.tidakLulusCount).toBe(1);
    expect(batchUpdates).toEqual([
      { ids: [102], statusKelulusan: StatusKelulusan.LULUS },
      { ids: [103], statusKelulusan: StatusKelulusan.CADANGAN },
      { ids: [101], statusKelulusan: StatusKelulusan.TIDAK_LULUS },
    ]);
  });

  it('mempromosikan peserta CADANGAN teratas sesuai sisa kuota jurusan', async () => {
    mockPrisma.programStudi.findUnique.mockResolvedValue({
      id: 10,
      kodeProdi: 'PPLG',
      namaProdi: 'PPLG',
      kuota: 3,
    });
    mockPrisma.pendaftaran.count.mockResolvedValue(2);
    mockPrisma.pendaftaran.findMany.mockResolvedValue([
      {
        id: 201,
        noPendaftaran: 'SPMB-2026-0201',
        catatanVerifikator: null,
        pendaftar: { namaLengkap: 'Cadangan A' },
        nilaiSeleksi: { nilaiAkhir: 81.5 },
      },
      {
        id: 202,
        noPendaftaran: 'SPMB-2026-0202',
        catatanVerifikator: null,
        pendaftar: { namaLengkap: 'Cadangan B' },
        nilaiSeleksi: { nilaiAkhir: 89.0 },
      },
    ]);

    mockPrisma.pendaftaran.update.mockImplementation(async ({ where, data }) => ({
      id: where.id,
      ...data,
    }));
    mockPrisma.$transaction.mockImplementation(async (promises: Array<Promise<unknown>>) =>
      Promise.all(promises),
    );

    const res = await service.promosiCadangan(1, { prodiId: 10 });

    expect(res.sisaKuotaSebelumnya).toBe(1);
    expect(res.dipromosikanCount).toBe(1);
    expect(res.sisaCadangan).toBe(1);
    expect(res.promotedStudents[0].id).toBe(202);
    expect(mockPrisma.pendaftaran.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 202 },
        data: expect.objectContaining({
          statusKelulusan: StatusKelulusan.LULUS,
          statusDaftarUlang: StatusDaftarUlang.BELUM_DAFTAR_ULANG,
        }),
      }),
    );
  });
});
