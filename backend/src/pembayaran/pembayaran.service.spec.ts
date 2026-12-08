import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { StatusBayar, StatusPendaftaran } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PembayaranService } from './pembayaran.service';

describe('PembayaranService', () => {
  let service: PembayaranService;

  const mockPrisma = {
    pendaftar: { findUnique: jest.fn() },
    pembayaran: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PembayaranService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PembayaranService>(PembayaranService);
  });

  it('menolak konfirmasi pembayaran dari server jika status pendaftaran belum TERVERIFIKASI', async () => {
    mockPrisma.pembayaran.findUnique.mockResolvedValue({
      id: 1,
      statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
      pendaftaran: {
        statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI,
        pendaftar: { userId: 10 },
      },
    });

    await expect(
      service.confirmEPayment(1, 10, 'QRIS'),
    ).rejects.toThrow(BadRequestException);
  });

  it('mengubah status pembayaran ke GAGAL jika timer 10 menit telah lewat saat pendaftar mengajukan pembayaran', async () => {
    mockPrisma.pembayaran.findUnique.mockResolvedValue({
      id: 2,
      statusBayar: StatusBayar.BELUM_BAYAR,
      expiredAt: new Date(Date.now() - 5000),
      pendaftaran: {
        statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
        pendaftar: { userId: 10 },
      },
    });
    mockPrisma.pembayaran.update.mockResolvedValue({
      id: 2,
      statusBayar: StatusBayar.GAGAL,
    });

    await expect(
      service.confirmEPayment(2, 10, 'TRANSFER_VA'),
    ).rejects.toThrow(BadRequestException);

    expect(mockPrisma.pembayaran.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { statusBayar: StatusBayar.GAGAL },
    });
  });

  it('mengubah status pembayaran BELUM_BAYAR menjadi MENUNGGU_KONFIRMASI saat pendaftar mengajukan pembayaran', async () => {
    mockPrisma.pembayaran.findUnique.mockResolvedValue({
      id: 3,
      statusBayar: StatusBayar.BELUM_BAYAR,
      expiredAt: new Date(Date.now() + 300_000),
      pendaftaran: {
        statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
        pendaftar: { userId: 10 },
      },
    });
    mockPrisma.pembayaran.update.mockResolvedValue({
      id: 3,
      statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
    });

    const res = await service.confirmEPayment(3, 10, 'E_WALLET');
    expect(res.statusBayar).toBe(StatusBayar.MENUNGGU_KONFIRMASI);
    expect(mockPrisma.pembayaran.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 3 },
        data: expect.objectContaining({
          statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
          expiredAt: null,
          metodePembayaran: 'E_WALLET',
        }),
      }),
    );
  });

  it('menolak konfirmasi Admin jika pendaftar belum mengajukan pembayaran (status masih BELUM_BAYAR)', async () => {
    mockPrisma.pembayaran.findUnique.mockResolvedValue({
      id: 4,
      statusBayar: StatusBayar.BELUM_BAYAR,
      pendaftaran: {
        statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
      },
    });

    await expect(
      service.verifyByAdmin(4, { statusBayar: StatusBayar.LUNAS }),
    ).rejects.toThrow(BadRequestException);
  });

  it('mengubah status MENUNGGU_KONFIRMASI menjadi LUNAS saat Admin mengonfirmasi pembayaran', async () => {
    mockPrisma.pembayaran.findUnique.mockResolvedValue({
      id: 5,
      statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
      waktuBayar: new Date(),
      pendaftaran: {
        statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
      },
    });
    mockPrisma.pembayaran.update.mockResolvedValue({
      id: 5,
      statusBayar: StatusBayar.LUNAS,
    });

    const res = await service.verifyByAdmin(5, {
      statusBayar: StatusBayar.LUNAS,
    });
    expect(res.statusBayar).toBe(StatusBayar.LUNAS);
  });
});
