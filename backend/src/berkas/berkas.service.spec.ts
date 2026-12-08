import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { StatusBayar, StatusPendaftaran, StatusValidasiBerkas } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BerkasService } from './berkas.service';

describe('BerkasService', () => {
  let service: BerkasService;

  const mockPrisma = {
    persyaratan: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    pendaftaran: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    berkasPendaftar: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    pembayaran: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    detailPendaftaran: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BerkasService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<BerkasService>(BerkasService);
  });

  it('otomatis mengubah status pendaftaran menjadi DITOLAK jika ada berkas dinyatakan DITOLAK', async () => {
    mockPrisma.berkasPendaftar.findUnique.mockResolvedValue({
      id: 10,
      pendaftaranId: 5,
      jenisBerkas: 'RAPOR',
    });
    mockPrisma.berkasPendaftar.update.mockResolvedValue({
      id: 10,
      pendaftaranId: 5,
      statusValidasi: StatusValidasiBerkas.DITOLAK,
      keteranganTolak: 'Scan buram',
    });
    mockPrisma.persyaratan.findMany.mockResolvedValue([
      { kode: 'PAS_FOTO', wajib: true },
      { kode: 'RAPOR', wajib: true },
    ]);
    mockPrisma.berkasPendaftar.findMany.mockResolvedValue([
      { jenisBerkas: 'PAS_FOTO', statusValidasi: StatusValidasiBerkas.VALID },
      {
        jenisBerkas: 'RAPOR',
        statusValidasi: StatusValidasiBerkas.DITOLAK,
        keteranganTolak: 'Scan buram',
      },
    ]);
    mockPrisma.pendaftaran.update.mockResolvedValue({
      id: 5,
      statusPendaftaran: StatusPendaftaran.DITOLAK,
    });

    const result = await service.validateBerkas(10, 1, {
      statusValidasi: StatusValidasiBerkas.DITOLAK,
      keteranganTolak: 'Scan buram',
    });

    expect(result.pendaftaranStatus).toBe(StatusPendaftaran.DITOLAK);
  });

  it('otomatis mengubah status pendaftaran menjadi TERVERIFIKASI jika seluruh berkas wajib dinyatakan VALID', async () => {
    mockPrisma.berkasPendaftar.findUnique.mockResolvedValue({
      id: 11,
      pendaftaranId: 5,
      jenisBerkas: 'RAPOR',
    });
    mockPrisma.berkasPendaftar.update.mockResolvedValue({
      id: 11,
      pendaftaranId: 5,
      statusValidasi: StatusValidasiBerkas.VALID,
    });
    mockPrisma.persyaratan.findMany.mockResolvedValue([
      { kode: 'PAS_FOTO', wajib: true },
      { kode: 'RAPOR', wajib: true },
    ]);
    mockPrisma.berkasPendaftar.findMany.mockResolvedValue([
      { jenisBerkas: 'PAS_FOTO', statusValidasi: StatusValidasiBerkas.VALID },
      { jenisBerkas: 'RAPOR', statusValidasi: StatusValidasiBerkas.VALID },
    ]);
    mockPrisma.pendaftaran.update.mockResolvedValue({
      id: 5,
      statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
    });
    mockPrisma.pembayaran.findFirst.mockResolvedValue(null);
    mockPrisma.detailPendaftaran.count.mockResolvedValue(2);
    mockPrisma.pembayaran.create.mockResolvedValue({
      id: 1,
      pendaftaranId: 5,
      statusBayar: StatusBayar.BELUM_BAYAR,
    });

    const result = await service.validateBerkas(11, 1, {
      statusValidasi: StatusValidasiBerkas.VALID,
    });

    expect(result.pendaftaranStatus).toBe(StatusPendaftaran.TERVERIFIKASI);
    expect(mockPrisma.pembayaran.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          pendaftaranId: 5,
          jumlahBayar: 100000,
          statusBayar: StatusBayar.BELUM_BAYAR,
        }),
      }),
    );
  });

  it('menolak validasi DITOLAK tanpa keteranganTolak', async () => {
    mockPrisma.berkasPendaftar.findUnique.mockResolvedValue({ id: 12 });

    await expect(
      service.validateBerkas(12, 1, {
        statusValidasi: StatusValidasiBerkas.DITOLAK,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
