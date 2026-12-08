import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  StatusBayar,
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PendaftaranService } from './pendaftaran.service';

describe('PendaftaranService', () => {
  let service: PendaftaranService;

  const mockPrisma = {
    user: { findUnique: jest.fn() },
    pendaftar: { findUnique: jest.fn(), create: jest.fn() },
    jalurSeleksi: { findUnique: jest.fn(), findFirst: jest.fn() },
    programStudi: { findMany: jest.fn(), findUnique: jest.fn() },
    persyaratan: { findMany: jest.fn() },
    pendaftaran: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    pembayaran: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PendaftaranService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PendaftaranService>(PendaftaranService);
  });

  it('menolak pilihan jurusan ganda atau lebih dari 2 jurusan', async () => {
    await expect(
      service.create(1, { jalurId: 1, prodiIds: [2, 2] }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create(1, { jalurId: 1, prodiIds: [1, 2, 3] }),
    ).rejects.toThrow(BadRequestException);
  });

  it('menolak pendaftaran kedua karena satu akun pendaftar hanya boleh mendaftar sekali', async () => {
    const now = new Date();
    mockPrisma.pendaftar.findUnique.mockResolvedValue({ id: 5, userId: 1 });
    mockPrisma.jalurSeleksi.findUnique.mockResolvedValue({
      id: 2,
      isAktif: true,
      tanggalBuka: new Date(now.getTime() - 86400000),
      tanggalTutup: new Date(now.getTime() + 86400000),
    });
    mockPrisma.programStudi.findMany.mockResolvedValue([
      { id: 3, isAktif: true },
    ]);
    mockPrisma.pendaftaran.findFirst.mockResolvedValue({ id: 99, jalurId: 1 });

    await expect(
      service.create(1, { jalurId: 2, prodiIds: [3] }),
    ).rejects.toThrow(ConflictException);
  });

  it('membuat PENDAFTARAN (Menunggu) dan DETAIL_PENDAFTARAN untuk 2 jurusan tanpa menerbitkan kode pembayaran sebelum verifikasi Admin', async () => {
    const now = new Date();
    mockPrisma.pendaftar.findUnique.mockResolvedValue({ id: 5, userId: 1 });
    mockPrisma.jalurSeleksi.findUnique.mockResolvedValue({
      id: 3,
      isAktif: true,
      tanggalBuka: new Date(now.getTime() - 86400000),
      tanggalTutup: new Date(now.getTime() + 86400000),
    });
    mockPrisma.programStudi.findMany.mockResolvedValue([
      { id: 1, isAktif: true },
      { id: 2, isAktif: true },
    ]);
    mockPrisma.pendaftaran.findFirst.mockResolvedValue(null);

    const createdDetails: Array<{ prodiId: number; pilihanKe: number }> = [];
    const pembayaranCreateMock = jest.fn();

    mockPrisma.$transaction.mockImplementation(async (cb) => {
      const tx = {
        pendaftaran: {
          create: jest.fn().mockResolvedValue({ id: 12 }),
          update: jest.fn().mockResolvedValue({ id: 12 }),
          findUnique: jest.fn().mockResolvedValue({
            id: 12,
            noPendaftaran: 'SPMB-2026-0012',
            statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI,
            pembayaran: [],
          }),
        },
        detailPendaftaran: {
          createMany: jest.fn(async ({ data }) => {
            createdDetails.push(...data);
            return { count: data.length };
          }),
        },
        pembayaran: {
          create: pembayaranCreateMock,
        },
      };
      return cb(tx);
    });

    const result = await service.create(1, { jalurId: 3, prodiIds: [1, 2] });
    expect(result?.id).toBe(12);
    expect(createdDetails).toHaveLength(2);
    expect(pembayaranCreateMock).not.toHaveBeenCalled();
  });

  it('menerbitkan kode pembayaran BELUM_BAYAR secara otomatis saat admin menetapkan TERVERIFIKASI', async () => {
    mockPrisma.persyaratan.findMany.mockResolvedValue([
      { kode: 'PAS_FOTO', nama: 'Pas Foto' },
      { kode: 'RAPOR', nama: 'Rapor' },
    ]);
    mockPrisma.pendaftaran.findUnique.mockResolvedValue({
      id: 1,
      berkas: [
        { jenisBerkas: 'PAS_FOTO', statusValidasi: 'VALID' },
        { jenisBerkas: 'RAPOR', statusValidasi: 'VALID' },
      ],
      detailPendaftarans: [{ prodiId: 1 }, { prodiId: 2 }],
      pembayaran: [],
    });
    mockPrisma.pembayaran.create.mockResolvedValue({
      id: 1,
      kodeInvoice: 'INV-2026-0001',
      jumlahBayar: 100000,
      statusBayar: StatusBayar.BELUM_BAYAR,
    });
    mockPrisma.pendaftaran.update.mockImplementation(async ({ data }) => ({
      id: 1,
      ...data,
    }));

    const res = await service.verifyByAdmin(1, 99, {
      statusPendaftaran: StatusPendaftaran.TERVERIFIKASI,
    });
    expect(res.statusPendaftaran).toBe(StatusPendaftaran.TERVERIFIKASI);
    expect(mockPrisma.pembayaran.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          pendaftaranId: 1,
          jumlahBayar: 100000,
          statusBayar: StatusBayar.BELUM_BAYAR,
        }),
      }),
    );
  });

  it('menolak konfirmasi daftar ulang jika peserta belum berstatus LULUS', async () => {
    mockPrisma.pendaftaran.findUnique.mockResolvedValue({
      id: 7,
      statusKelulusan: StatusKelulusan.CADANGAN,
      pendaftar: { userId: 1 },
    });

    await expect(
      service.submitDaftarUlang(7, 1, { aksi: 'KONFIRMASI' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('memperbarui status daftar ulang menjadi MENGUNDURKAN_DIRI saat peserta LULUS mengundurkan diri', async () => {
    mockPrisma.pendaftaran.findUnique.mockResolvedValue({
      id: 8,
      statusKelulusan: StatusKelulusan.LULUS,
      statusDaftarUlang: StatusDaftarUlang.BELUM_DAFTAR_ULANG,
      pendaftar: { userId: 1 },
    });
    mockPrisma.pendaftaran.update.mockImplementation(async ({ data }) => ({
      id: 8,
      ...data,
    }));

    const res = await service.submitDaftarUlang(8, 1, {
      aksi: 'MUNDUR',
      catatan: 'Diterima di jalur lain',
    });

    expect(res.statusDaftarUlang).toBe(StatusDaftarUlang.MENGUNDURKAN_DIRI);
    expect(mockPrisma.pendaftaran.update).toHaveBeenCalledTimes(1);
  });
});
