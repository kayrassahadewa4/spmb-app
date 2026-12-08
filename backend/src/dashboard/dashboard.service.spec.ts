import { Test, TestingModule } from '@nestjs/testing';
import {
  StatusBayar,
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
  StatusValidasiBerkas,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;

  const mockPrisma = {
    user: { findUnique: jest.fn() },
    pendaftar: { count: jest.fn(), findUnique: jest.fn() },
    pendaftaran: {
      groupBy: jest.fn(),
      findMany: jest.fn(),
    },
    detailPendaftaran: { findMany: jest.fn() },
    persyaratan: { findMany: jest.fn() },
    berkasPendaftar: { groupBy: jest.fn() },
    pembayaran: {
      groupBy: jest.fn(),
      findMany: jest.fn(),
    },
    nilaiSeleksi: { aggregate: jest.fn() },
    programStudi: { findMany: jest.fn() },
    jalurSeleksi: { findMany: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('menghitung statistik agregat dashboard admin dengan benar', async () => {
    mockPrisma.pendaftar.count.mockResolvedValue(4);
    mockPrisma.pendaftaran.groupBy
      .mockResolvedValueOnce([
        { statusPendaftaran: StatusPendaftaran.TERVERIFIKASI, _count: { _all: 2 } },
        { statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI, _count: { _all: 1 } },
        { statusPendaftaran: StatusPendaftaran.PERLU_REVISI, _count: { _all: 1 } },
      ])
      .mockResolvedValueOnce([
        { statusKelulusan: StatusKelulusan.LULUS, _count: { _all: 2 } },
        { statusKelulusan: StatusKelulusan.PROSES_SELEKSI, _count: { _all: 2 } },
      ])
      .mockResolvedValueOnce([
        { statusDaftarUlang: StatusDaftarUlang.TERKONFIRMASI, _count: { _all: 1 } },
        { statusDaftarUlang: StatusDaftarUlang.BELUM_DAFTAR_ULANG, _count: { _all: 1 } },
      ])
      .mockResolvedValueOnce([{ prodiId: 1, _count: { _all: 2 } }]);

    mockPrisma.berkasPendaftar.groupBy.mockResolvedValue([
      { statusValidasi: StatusValidasiBerkas.VALID, _count: { _all: 14 } },
      { statusValidasi: StatusValidasiBerkas.MENUNGGU, _count: { _all: 5 } },
      { statusValidasi: StatusValidasiBerkas.DITOLAK, _count: { _all: 1 } },
    ]);

    mockPrisma.pembayaran.groupBy.mockResolvedValue([
      {
        statusBayar: StatusBayar.LUNAS,
        _count: { _all: 3 },
        _sum: { jumlahBayar: 550000 },
      },
      {
        statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
        _count: { _all: 1 },
        _sum: { jumlahBayar: 200000 },
      },
    ]);

    mockPrisma.nilaiSeleksi.aggregate.mockResolvedValue({
      _count: { _all: 2 },
      _avg: { nilaiAkhir: 88.45 },
      _max: { nilaiAkhir: 92.5 },
    });

    const today = new Date();
    const olderDate = new Date(today.getTime() - 20 * 86_400_000);
    mockPrisma.pendaftaran.findMany
      .mockResolvedValueOnce([
        { tanggalDaftar: olderDate },
        { tanggalDaftar: today },
      ])
      .mockResolvedValueOnce([]);

    mockPrisma.programStudi.findMany.mockResolvedValue([
      {
        id: 1,
        kodeProdi: 'PPLG',
        namaProdi: 'PPLG',
        jenjang: 'SMK',
        fakultas: 'Teknologi Informasi',
        kuota: 72,
        isAktif: true,
        _count: { pendaftarans: 2 },
      },
    ]);
    mockPrisma.jalurSeleksi.findMany.mockResolvedValue([
      {
        id: 1,
        kodeJalur: 'REG',
        namaJalur: 'Reguler',
        tahunAkademik: '2026/2027',
        biayaPendaftaran: 200000,
        isAktif: true,
        _count: { pendaftarans: 4 },
      },
    ]);
    mockPrisma.pembayaran.findMany.mockResolvedValue([]);

    const result = await service.getAdminSummary();

    expect(result.kpi.totalPendaftaran).toBe(4);
    expect(result.kpi.pembayaranPending).toBe(1);
    expect(result.kpi.totalPemasukanLunas).toBe(550000);
    expect(result.statistik.statusBerkas).toEqual({
      MENUNGGU: 5,
      VALID: 14,
      DITOLAK: 1,
    });
    expect(result.statistik.statusKelulusan).toEqual({
      PROSES_SELEKSI: 2,
      LULUS: 2,
      CADANGAN: 0,
      TIDAK_LULUS: 0,
    });
    expect(result.statistik.nilai).toEqual({
      totalDinilai: 2,
      rataRataNilaiAkhir: 88.45,
      nilaiTertinggi: 92.5,
    });
    expect(result.statistik.trenHarian).toHaveLength(14);
    const lastDay = result.statistik.trenHarian[13];
    expect(lastDay.jumlah).toBe(1);
    expect(lastDay.kumulatif).toBe(2);
  });

  it('memberikan rekomendasi jurusan personal yang berbeda untuk setiap pendaftar beserta statistik minat pendaftar', async () => {
    const activeProdis = [
      { id: 1, kodeProdi: 'PPLG', namaProdi: 'PPLG', fakultas: 'Teknologi Informasi', kuota: 72, kataKunciMinat: 'teknologi, pemrograman, web', isAktif: true, _count: { pendaftarans: 2, detailPendaftarans: 2 } },
      { id: 2, kodeProdi: 'DKV', namaProdi: 'DKV', fakultas: 'Seni & Ekonomi Kreatif', kuota: 72, kataKunciMinat: 'desain, kreatif, visual', isAktif: true, _count: { pendaftarans: 2, detailPendaftarans: 2 } },
      { id: 3, kodeProdi: 'MPLB', namaProdi: 'MPLB', fakultas: 'Bisnis & Manajemen', kuota: 72, kataKunciMinat: 'bisnis, administrasi, kantor', isAktif: true, _count: { pendaftarans: 1, detailPendaftarans: 1 } },
      { id: 4, kodeProdi: 'LPKC', namaProdi: 'LPKC', fakultas: 'Kesehatan & Pekerjaan Sosial', kuota: 36, kataKunciMinat: 'kesehatan, keperawatan, empati', isAktif: true, _count: { pendaftarans: 1, detailPendaftarans: 1 } },
    ];

    mockPrisma.persyaratan.findMany.mockResolvedValue([{ kode: 'PAS_FOTO' }]);
    mockPrisma.programStudi.findMany.mockResolvedValue(activeProdis);
    mockPrisma.detailPendaftaran.findMany.mockResolvedValue([
      { pendaftaranId: 1, prodiId: 1, pilihanKe: 1 },
      { pendaftaranId: 1, prodiId: 2, pilihanKe: 2 },
      { pendaftaranId: 2, prodiId: 2, pilihanKe: 1 },
      { pendaftaranId: 2, prodiId: 1, pilihanKe: 2 },
      { pendaftaranId: 3, prodiId: 3, pilihanKe: 1 },
      { pendaftaranId: 4, prodiId: 4, pilihanKe: 1 },
    ]);
    mockPrisma.pendaftaran.groupBy.mockResolvedValue([
      { prodiId: 1, _count: { _all: 1 } },
    ]);

    mockPrisma.user.findUnique
      .mockResolvedValueOnce({ id: 3, email: 'nadia@test.id' })
      .mockResolvedValueOnce({ id: 4, email: 'rakha@test.id' })
      .mockResolvedValueOnce({ id: 5, email: 'siti@test.id' })
      .mockResolvedValueOnce({ id: 6, email: 'bima@test.id' });
    mockPrisma.pendaftar.findUnique.mockResolvedValue(null);

    const resA = await service.getPendaftarSummary(3);
    const resB = await service.getPendaftarSummary(4);
    const resC = await service.getPendaftarSummary(5);
    const resD = await service.getPendaftarSummary(6);

    const topIds = [
      resA.rekomendasiPersonal?.rekomendasiUtama[0]?.kodeProdi,
      resB.rekomendasiPersonal?.rekomendasiUtama[0]?.kodeProdi,
      resC.rekomendasiPersonal?.rekomendasiUtama[0]?.kodeProdi,
      resD.rekomendasiPersonal?.rekomendasiUtama[0]?.kodeProdi,
    ];
    expect(new Set(topIds).size).toBe(4);
    expect(
      resA.rekomendasiPersonal?.statistikMinatPendaftar.totalPilihanTercatat,
    ).toBe(6);
    expect(
      resA.rekomendasiPersonal?.statistikMinatPendaftar.sebaranJurusan,
    ).toHaveLength(4);
  });
});
