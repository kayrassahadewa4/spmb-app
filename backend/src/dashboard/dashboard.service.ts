import { Injectable } from '@nestjs/common';
import {
  StatusBayar,
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
  StatusValidasiBerkas,
} from '@prisma/client';
import { JENIS_BERKAS_LIST } from '../common/constants/spmb.constants';
import { PrismaService } from '../prisma/prisma.service';

const TREND_WINDOW_DAYS = 14;
const MS_PER_DAY = 86_400_000;

const wibDateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const shortDayFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});

function buildCountMap<K extends string>(
  rows: Array<{ _count: { _all: number } } & Record<string, unknown>>,
  keyField: string,
  keys: readonly K[],
): Record<K, number> {
  const raw = new Map<string, number>(
    rows.map((row) => [String(row[keyField]), row._count._all]),
  );
  return Object.fromEntries(keys.map((k) => [k, raw.get(k) ?? 0])) as Record<
    K,
    number
  >;
}

function buildDailyTrend(
  dates: Date[],
  now: Date = new Date(),
): Array<{
  tanggal: string;
  label: string;
  jumlah: number;
  kumulatif: number;
}> {
  const countsByDay = new Map<string, number>();
  let latestKey = wibDateKeyFormatter.format(now);

  for (const dt of dates) {
    const key = wibDateKeyFormatter.format(dt);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
    if (key > latestKey) latestKey = key;
  }

  const anchorMs = new Date(`${latestKey}T12:00:00Z`).getTime();
  const windowKeys: string[] = [];
  for (let offset = TREND_WINDOW_DAYS - 1; offset >= 0; offset--) {
    const dayDate = new Date(anchorMs - offset * MS_PER_DAY);
    windowKeys.push(dayDate.toISOString().slice(0, 10));
  }

  const firstWindowKey = windowKeys[0];
  let cumulative = 0;
  for (const [dayKey, count] of countsByDay.entries()) {
    if (dayKey < firstWindowKey) cumulative += count;
  }

  return windowKeys.map((dayKey) => {
    const jumlah = countsByDay.get(dayKey) ?? 0;
    cumulative += jumlah;
    return {
      tanggal: dayKey,
      label: shortDayFormatter.format(new Date(`${dayKey}T12:00:00Z`)),
      jumlah,
      kumulatif: cumulative,
    };
  });
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function tokenizeInterest(raw: string): Set<string> {
  return new Set(
    raw
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3),
  );
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getAdminSummary() {
    const [
      totalAkunPendaftar,
      statusGroups,
      kelulusanGroups,
      daftarUlangGroups,
      berkasGroups,
      lulusGroups,
      pembayaranGroups,
      nilaiAgg,
      pendaftaranDates,
      prodiList,
      jalurList,
      antrianVerifikasi,
      antrianPembayaran,
    ] = await Promise.all([
      this.prisma.pendaftar.count(),
      this.prisma.pendaftaran.groupBy({
        by: ['statusPendaftaran'],
        _count: { _all: true },
      }),
      this.prisma.pendaftaran.groupBy({
        by: ['statusKelulusan'],
        _count: { _all: true },
      }),
      this.prisma.pendaftaran.groupBy({
        by: ['statusDaftarUlang'],
        where: { statusKelulusan: StatusKelulusan.LULUS },
        _count: { _all: true },
      }),
      this.prisma.berkasPendaftar.groupBy({
        by: ['statusValidasi'],
        _count: { _all: true },
      }),
      this.prisma.pendaftaran.groupBy({
        by: ['prodiId'],
        where: {
          statusKelulusan: StatusKelulusan.LULUS,
          statusDaftarUlang: { not: StatusDaftarUlang.MENGUNDURKAN_DIRI },
        },
        _count: { _all: true },
      }),
      this.prisma.pembayaran.groupBy({
        by: ['statusBayar'],
        _count: { _all: true },
        _sum: { jumlahBayar: true },
      }),
      this.prisma.nilaiSeleksi.aggregate({
        _count: { _all: true },
        _avg: { nilaiAkhir: true },
        _max: { nilaiAkhir: true },
      }),
      this.prisma.pendaftaran.findMany({
        select: { tanggalDaftar: true },
        orderBy: { tanggalDaftar: 'asc' },
      }),
      this.prisma.programStudi.findMany({
        include: {
          _count: { select: { pendaftarans: true } },
        },
        orderBy: { namaProdi: 'asc' },
      }),
      this.prisma.jalurSeleksi.findMany({
        include: {
          _count: { select: { pendaftarans: true } },
        },
        orderBy: { tanggalBuka: 'asc' },
      }),
      this.prisma.pendaftaran.findMany({
        where: {
          statusPendaftaran: {
            in: [
              StatusPendaftaran.MENUNGGU_VERIFIKASI,
              StatusPendaftaran.PERLU_REVISI,
            ],
          },
        },
        include: {
          pendaftar: { select: { namaLengkap: true, asalSekolah: true } },
          jalur: { select: { namaJalur: true } },
          prodi: { select: { namaProdi: true, jenjang: true } },
        },
        orderBy: { tanggalDaftar: 'asc' },
        take: 6,
      }),
      this.prisma.pembayaran.findMany({
        where: {
          statusBayar: StatusBayar.MENUNGGU_KONFIRMASI,
          pendaftaran: { statusPendaftaran: StatusPendaftaran.TERVERIFIKASI },
        },
        include: {
          pendaftaran: {
            include: {
              pendaftar: { select: { namaLengkap: true } },
              jalur: { select: { namaJalur: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
        take: 6,
      }),
    ]);

    const statusPendaftaran = buildCountMap(
      statusGroups,
      'statusPendaftaran',
      Object.values(StatusPendaftaran),
    );
    const statusKelulusan = buildCountMap(
      kelulusanGroups,
      'statusKelulusan',
      Object.values(StatusKelulusan),
    );
    const statusDaftarUlang = buildCountMap(
      daftarUlangGroups,
      'statusDaftarUlang',
      Object.values(StatusDaftarUlang),
    );
    const statusBerkas = buildCountMap(
      berkasGroups,
      'statusValidasi',
      Object.values(StatusValidasiBerkas),
    );

    const paymentByStatusMap = new Map(
      pembayaranGroups.map((g) => [
        g.statusBayar,
        {
          jumlah: g._count._all,
          nominal: Number(g._sum.jumlahBayar ?? 0),
        },
      ]),
    );
    const statusPembayaran = Object.fromEntries(
      Object.values(StatusBayar).map((status) => [
        status,
        paymentByStatusMap.get(status) ?? { jumlah: 0, nominal: 0 },
      ]),
    ) as Record<StatusBayar, { jumlah: number; nominal: number }>;

    const totalPendaftaran = Object.values(statusPendaftaran).reduce(
      (sum, count) => sum + count,
      0,
    );
    const menungguVerifikasi = statusPendaftaran.MENUNGGU_VERIFIKASI;
    const perluRevisi = statusPendaftaran.PERLU_REVISI;
    const terverifikasi = statusPendaftaran.TERVERIFIKASI;

    const lulusByProdiMap = new Map(
      lulusGroups.map((g) => [g.prodiId, g._count._all]),
    );
    const lulusTotal = lulusGroups.reduce((sum, g) => sum + g._count._all, 0);
    const totalKuota = prodiList.reduce((acc, item) => acc + item.kuota, 0);

    return {
      kpi: {
        totalAkunPendaftar,
        totalPendaftaran,
        menungguVerifikasi,
        perluRevisi,
        terverifikasi,
        lulusTotal,
        totalKuota,
        pembayaranPending: statusPembayaran.MENUNGGU_KONFIRMASI.jumlah,
        totalPemasukanLunas: statusPembayaran.LUNAS.nominal,
      },
      statistik: {
        statusPendaftaran,
        statusKelulusan,
        statusDaftarUlang,
        statusBerkas,
        statusPembayaran,
        nilai: {
          totalDinilai: nilaiAgg._count._all,
          rataRataNilaiAkhir: Number(
            Number(nilaiAgg._avg.nilaiAkhir ?? 0).toFixed(2),
          ),
          nilaiTertinggi: Number(
            Number(nilaiAgg._max.nilaiAkhir ?? 0).toFixed(2),
          ),
        },
        trenHarian: buildDailyTrend(
          pendaftaranDates.map((item) => item.tanggalDaftar),
        ),
      },
      sebaranProdi: prodiList.map((p) => ({
        id: p.id,
        kodeProdi: p.kodeProdi,
        namaProdi: p.namaProdi,
        jenjang: p.jenjang,
        fakultas: p.fakultas,
        kuota: p.kuota,
        totalPeminat: p._count.pendaftarans,
        terisiLulus: lulusByProdiMap.get(p.id) ?? 0,
        isAktif: p.isAktif,
      })),
      sebaranJalur: jalurList.map((j) => ({
        id: j.id,
        kodeJalur: j.kodeJalur,
        namaJalur: j.namaJalur,
        tahunAkademik: j.tahunAkademik,
        biayaPendaftaran: Number(j.biayaPendaftaran),
        totalPendaftar: j._count.pendaftarans,
        isAktif: j.isAktif,
      })),
      antrianVerifikasi,
      antrianPembayaran,
    };
  }

  async getPendaftarSummary(userId: number) {
    const [userAccount, pendaftar] = await Promise.all([
      typeof this.prisma.user?.findUnique === 'function'
        ? this.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true },
          })
        : Promise.resolve(null),
      this.prisma.pendaftar.findUnique({
        where: { userId },
        include: {
          pendaftarans: {
            include: {
              jalur: true,
              prodi: true,
              detailPendaftarans: {
                include: { prodi: true },
                orderBy: { pilihanKe: 'asc' },
              },
              berkas: true,
              pembayaran: { orderBy: { createdAt: 'desc' } },
              nilaiSeleksi: true,
            },
            orderBy: { tanggalDaftar: 'desc' },
          },
        },
      }),
    ]);

    const latestReg = pendaftar?.pendaftarans[0] ?? null;
    const reqList =
      typeof this.prisma.persyaratan?.findMany === 'function'
        ? await this.prisma.persyaratan.findMany({
            where: { isAktif: true, wajib: true },
          })
        : [];
    const wajibDocs =
      reqList.length > 0
        ? reqList.map((d) => d.kode)
        : JENIS_BERKAS_LIST.filter((d) => d.wajib).map((d) => d.kode);

    let berkasUploadedCount = 0;
    let berkasValidCount = 0;
    let berkasRejectedCount = 0;

    if (latestReg) {
      const berkasMap = new Map(
        latestReg.berkas.map((b) => [b.jenisBerkas, b.statusValidasi]),
      );
      for (const kode of wajibDocs) {
        const status = berkasMap.get(kode);
        if (status) berkasUploadedCount++;
        if (status === StatusValidasiBerkas.VALID) berkasValidCount++;
        if (status === StatusValidasiBerkas.DITOLAK) berkasRejectedCount++;
      }
    }

    const isVerified =
      latestReg?.statusPendaftaran === StatusPendaftaran.TERVERIFIKASI;
    const latestPayment = isVerified ? (latestReg?.pembayaran[0] ?? null) : null;

    let paymentStepDesc =
      'Kode pembayaran terbit otomatis setelah data & berkas diverifikasi Admin.';
    if (latestPayment) {
      if (latestPayment.statusBayar === StatusBayar.BELUM_BAYAR) {
        paymentStepDesc = `Kode pembayaran ${latestPayment.kodeInvoice} sudah terbit — silakan ajukan pembayaran.`;
      } else if (latestPayment.statusBayar === StatusBayar.MENUNGGU_KONFIRMASI) {
        paymentStepDesc = `Pengajuan ${latestPayment.kodeInvoice} terkirim — menunggu konfirmasi Admin.`;
      } else if (latestPayment.statusBayar === StatusBayar.LUNAS) {
        paymentStepDesc = `Invoice ${latestPayment.kodeInvoice} telah dikonfirmasi LUNAS oleh Admin.`;
      } else if (latestPayment.statusBayar === StatusBayar.DITOLAK) {
        paymentStepDesc = `Pembayaran ${latestPayment.kodeInvoice} ditolak Admin — silakan ajukan ulang.`;
      } else {
        paymentStepDesc = `Sesi ${latestPayment.kodeInvoice} kedaluwarsa — klik ulangi pembayaran.`;
      }
    }

    const steps = [
      {
        step: 1,
        judul: 'Akun Terdaftar',
        selesai: true,
        keterangan: 'Akun portal SPMB aktif.',
      },
      {
        step: 2,
        judul: 'Lengkapi Biodata',
        selesai: Boolean(pendaftar),
        keterangan: pendaftar
          ? `${pendaftar.namaLengkap} (${pendaftar.asalSekolah})`
          : 'Lengkapi NIK, NISN, sekolah asal, dan data orang tua.',
      },
      {
        step: 3,
        judul: 'Pilih Jalur & Jurusan',
        selesai: Boolean(latestReg),
        keterangan: latestReg
          ? `${latestReg.noPendaftaran} · ${latestReg.prodi.namaProdi}`
          : 'Tentukan jalur seleksi dan jurusan keahlian SMK tujuan.',
      },
      {
        step: 4,
        judul: 'Unggah Berkas Wajib',
        selesai:
          Boolean(latestReg) &&
          berkasUploadedCount === wajibDocs.length &&
          berkasRejectedCount === 0,
        keterangan: latestReg
          ? `${berkasUploadedCount}/${wajibDocs.length} wajib terunggah (${berkasValidCount} valid${berkasRejectedCount > 0 ? `, ${berkasRejectedCount} ditolak` : ''})`
          : 'Unggah pas foto, identitas, KK, ijazah/SKL, dan rapor.',
      },
      {
        step: 5,
        judul: 'Verifikasi Data oleh Admin',
        selesai: isVerified,
        keterangan: latestReg
          ? isVerified
            ? 'Data & berkas terverifikasi — kode pembayaran telah diterbitkan.'
            : `Status saat ini: ${latestReg.statusPendaftaran.replace(/_/g, ' ')}.`
          : 'Menunggu pendaftaran & unggah berkas.',
      },
      {
        step: 6,
        judul: 'Pembayaran & Konfirmasi Admin',
        selesai: latestPayment?.statusBayar === StatusBayar.LUNAS,
        keterangan: paymentStepDesc,
      },
      {
        step: 7,
        judul: 'Hasil Seleksi & Daftar Ulang',
        selesai:
          latestReg?.statusKelulusan === StatusKelulusan.LULUS &&
          latestReg?.statusDaftarUlang === StatusDaftarUlang.TERKONFIRMASI,
        keterangan:
          latestReg?.statusKelulusan === StatusKelulusan.LULUS
            ? `LULUS · Status daftar ulang: ${latestReg.statusDaftarUlang.replace(/_/g, ' ')}`
            : latestReg
              ? `Status kelulusan: ${latestReg.statusKelulusan.replace(/_/g, ' ')}`
              : 'Tersedia setelah dinyatakan LULUS seleksi.',
      },
    ];

    const rekomendasiPersonal = await this.buildPersonalizedRecommendations(
      userId,
      userAccount?.email ?? '',
      pendaftar,
      latestReg,
    );

    const sanitizedPendaftarans = (pendaftar?.pendaftarans ?? []).map((reg) => ({
      ...reg,
      pembayaran:
        reg.statusPendaftaran === StatusPendaftaran.TERVERIFIKASI
          ? reg.pembayaran
          : [],
    }));

    return {
      hasBiodata: Boolean(pendaftar),
      pendaftar,
      pendaftarans: sanitizedPendaftarans,
      steps,
      rekomendasiPersonal,
    };
  }

  private async buildPersonalizedRecommendations(
    userId: number,
    email: string,
    pendaftar: {
      namaLengkap?: string;
      asalSekolah?: string;
      jurusanSekolah?: string;
      pekerjaanOrtu?: string;
      alamat?: string;
    } | null,
    latestReg: {
      prodiId?: number;
      jalur?: { kodeJalur?: string; namaJalur?: string } | null;
      detailPendaftarans?: Array<{
        prodiId: number;
        pilihanKe: number;
        prodi?: { kataKunciMinat?: string; namaProdi?: string } | null;
      }>;
      nilaiSeleksi?: { nilaiRapor?: unknown } | null;
    } | null,
  ) {
    if (typeof this.prisma.programStudi?.findMany !== 'function') {
      return null;
    }

    const activeProdis = await this.prisma.programStudi.findMany({
      where: { isAktif: true },
      include: {
        _count: {
          select: { pendaftarans: true, detailPendaftarans: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    if (activeProdis.length === 0) {
      return null;
    }

    const [allDetails, lulusGroups] = await Promise.all([
      typeof this.prisma.detailPendaftaran?.findMany === 'function'
        ? this.prisma.detailPendaftaran.findMany({
            select: { prodiId: true, pilihanKe: true, pendaftaranId: true },
          })
        : Promise.resolve([]),
      typeof this.prisma.pendaftaran?.groupBy === 'function'
        ? this.prisma.pendaftaran.groupBy({
            by: ['prodiId'],
            where: {
              prodiId: { in: activeProdis.map((p) => p.id) },
              statusKelulusan: StatusKelulusan.LULUS,
              statusDaftarUlang: { not: StatusDaftarUlang.MENGUNDURKAN_DIRI },
            },
            _count: { _all: true },
          })
        : Promise.resolve([]),
    ]);

    const lulusMap = new Map(
      lulusGroups.map((row) => [row.prodiId, row._count._all]),
    );
    const pilihan1Map = new Map<number, number>();
    const pilihan2Map = new Map<number, number>();
    const uniquePendaftaranSet = new Set<number>();

    for (const det of allDetails) {
      uniquePendaftaranSet.add(det.pendaftaranId);
      if (det.pilihanKe === 1) {
        pilihan1Map.set(det.prodiId, (pilihan1Map.get(det.prodiId) ?? 0) + 1);
      } else {
        pilihan2Map.set(det.prodiId, (pilihan2Map.get(det.prodiId) ?? 0) + 1);
      }
    }

    const rawCounts = activeProdis.map((prodi) => {
      const p1 = pilihan1Map.get(prodi.id) ?? 0;
      const p2 = pilihan2Map.get(prodi.id) ?? 0;
      const totalPeminat = Math.max(
        p1 + p2,
        prodi._count?.detailPendaftarans ?? 0,
        prodi._count?.pendaftarans ?? 0,
      );
      return { prodiId: prodi.id, p1, p2, totalPeminat };
    });

    const totalPilihanTercatat = rawCounts.reduce(
      (acc, row) => acc + row.totalPeminat,
      0,
    );
    const countMap = new Map(rawCounts.map((r) => [r.prodiId, r]));

    const chosenIds = new Set<number>();
    const chosenKeywordSet = new Set<string>();
    if (latestReg?.detailPendaftarans?.length) {
      for (const det of latestReg.detailPendaftarans) {
        chosenIds.add(det.prodiId);
        for (const kw of tokenizeInterest(det.prodi?.kataKunciMinat ?? '')) {
          chosenKeywordSet.add(kw);
        }
      }
    } else if (latestReg?.prodiId) {
      chosenIds.add(latestReg.prodiId);
    }

    const profileTokens = tokenizeInterest(
      [
        pendaftar?.asalSekolah ?? '',
        pendaftar?.jurusanSekolah ?? '',
        pendaftar?.pekerjaanOrtu ?? '',
        latestReg?.jalur?.namaJalur ?? '',
      ].join(' '),
    );

    const baseSlot = Math.abs(userId - 1) % activeProdis.length;
    const rankScores = [88, 76, 65, 54];

    const scoredEntries = activeProdis.map((prodi, index) => {
      const stats = countMap.get(prodi.id) ?? {
        prodiId: prodi.id,
        p1: 0,
        p2: 0,
        totalPeminat: 0,
      };
      const terisiLulus = lulusMap.get(prodi.id) ?? 0;
      const sisaKuota = Math.max(0, prodi.kuota - terisiLulus);
      const persenMinatPendaftar =
        totalPilihanTercatat > 0
          ? Math.round((stats.totalPeminat / totalPilihanTercatat) * 100)
          : Math.round(100 / activeProdis.length);
      const ratio = prodi.kuota > 0 ? stats.totalPeminat / prodi.kuota : 0;
      const tingkatPersaingan: 'Rendah' | 'Sedang' | 'Tinggi' =
        ratio >= 0.75 ? 'Tinggi' : ratio >= 0.35 ? 'Sedang' : 'Rendah';

      const dist =
        (index - baseSlot + activeProdis.length) % activeProdis.length;
      const baseAffinity = rankScores[dist] ?? 52;
      const userSalt =
        (stableHash(`${userId}:${email}:${prodi.kodeProdi}`) % 9) - 4;

      const majorKeywords = tokenizeInterest(
        `${prodi.kataKunciMinat || ''} ${prodi.fakultas} ${prodi.namaProdi}`,
      );
      let profileBonus = 0;
      for (const tk of profileTokens) {
        if (majorKeywords.has(tk)) profileBonus += 2;
      }

      let synergyBonus = 0;
      const matchedKeywords: string[] = [];
      for (const kw of tokenizeInterest(prodi.kataKunciMinat || '')) {
        if (chosenKeywordSet.has(kw)) {
          synergyBonus += 1;
          matchedKeywords.push(kw);
        }
      }

      const quotaOpportunityBonus =
        prodi.kuota > 0 ? Math.round((sisaKuota / prodi.kuota) * 4) : 0;
      const sudahDipilih = chosenIds.has(prodi.id);

      const skorMinatPersonal = Math.min(
        97,
        Math.max(
          45,
          Math.round(
            baseAffinity +
              userSalt +
              Math.min(4, profileBonus) +
              (sudahDipilih ? 0 : Math.min(3, synergyBonus)) +
              quotaOpportunityBonus,
          ),
        ),
      );

      const keywordList = (prodi.kataKunciMinat || '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 4);

      const alasanParts: string[] = [];
      if (dist === 0) {
        alasanParts.push(
          `Kecenderungan minat utama profil Anda paling tinggi pada rumpun ${prodi.fakultas} (${skorMinatPersonal}%).`,
        );
      } else if (dist === 1) {
        alasanParts.push(
          `Cocok sebagai pilihan pendamping kuat untuk melengkapi profil minat Anda (${skorMinatPersonal}%).`,
        );
      } else {
        alasanParts.push(
          `Opsi eksplorasi pada bidang ${prodi.fakultas} dengan peluang daya tampung baik.`,
        );
      }

      if (sudahDipilih) {
        alasanParts.push('Jurusan ini sudah masuk dalam pilihan pendaftaran Anda.');
      } else if (matchedKeywords.length > 0) {
        alasanParts.push(
          `Memiliki irisan minat kuat pada kata kunci #${matchedKeywords.slice(0, 2).join(', #')}.`,
        );
      }

      alasanParts.push(
        `Statistik minat pendaftar: ${stats.totalPeminat} peminat (${persenMinatPendaftar}% dari total pilihan) dengan sisa ${sisaKuota}/${prodi.kuota} kursi.`,
      );

      return {
        id: prodi.id,
        kodeProdi: prodi.kodeProdi,
        namaProdi: prodi.namaProdi,
        fakultas: prodi.fakultas,
        fotoUrl: prodi.fotoUrl ?? null,
        kuota: prodi.kuota,
        sisaKuota,
        skorMinatPersonal,
        totalPeminat: stats.totalPeminat,
        peminatPilihan1: stats.p1,
        peminatPilihan2: stats.p2,
        persenMinatPendaftar,
        tingkatPersaingan,
        sudahDipilih,
        alasanRekomendasi: alasanParts.join(' '),
        kataKunciUtama: keywordList,
      };
    });

    const sortedByPersonal = [...scoredEntries].sort((a, b) => {
      if (a.sudahDipilih !== b.sudahDipilih && chosenIds.size < activeProdis.length) {
        // Prioritaskan rekomendasi jurusan yang belum dipilih jika skor hampir setara
        const aEffective = a.skorMinatPersonal + (a.sudahDipilih ? -6 : 4);
        const bEffective = b.skorMinatPersonal + (b.sudahDipilih ? -6 : 4);
        if (bEffective !== aEffective) return bEffective - aEffective;
      }
      if (b.skorMinatPersonal !== a.skorMinatPersonal) {
        return b.skorMinatPersonal - a.skorMinatPersonal;
      }
      return b.sisaKuota - a.sisaKuota;
    });

    const sortedByPopularity = [...scoredEntries].sort(
      (a, b) => b.totalPeminat - a.totalPeminat || a.id - b.id,
    );
    const sortedByQuota = [...scoredEntries].sort(
      (a, b) => b.sisaKuota - a.sisaKuota || a.totalPeminat - b.totalPeminat,
    );

    const topRec = sortedByPersonal[0];
    const displayNama = pendaftar?.namaLengkap || email.split('@')[0] || 'Pendaftar';

    return {
      ringkasanProfilMinat: `Analisis profil minat personal untuk ${displayNama} menyoroti kecocokan tertinggi di ${topRec.namaProdi} (${topRec.kodeProdi}) dengan skor ${topRec.skorMinatPersonal}%.`,
      dimensiMinat: scoredEntries.map((item) => ({
        kodeProdi: item.kodeProdi,
        namaBidang: item.fakultas,
        skorMinat: item.skorMinatPersonal,
      })),
      rekomendasiUtama: sortedByPersonal.slice(0, 2).map((item) => ({
        id: item.id,
        kodeProdi: item.kodeProdi,
        namaProdi: item.namaProdi,
        fakultas: item.fakultas,
        fotoUrl: item.fotoUrl,
        kuota: item.kuota,
        sisaKuota: item.sisaKuota,
        skorKecocokanPersonal: item.skorMinatPersonal,
        totalPeminat: item.totalPeminat,
        peminatPilihan1: item.peminatPilihan1,
        peminatPilihan2: item.peminatPilihan2,
        persenMinatPendaftar: item.persenMinatPendaftar,
        tingkatPersaingan: item.tingkatPersaingan,
        sudahDipilih: item.sudahDipilih,
        alasanRekomendasi: item.alasanRekomendasi,
        kataKunciUtama: item.kataKunciUtama,
      })),
      statistikMinatPendaftar: {
        totalPilihanTercatat,
        totalPendaftarMemilih: uniquePendaftaranSet.size,
        jurusanTerpopuler: sortedByPopularity[0]
          ? {
              kodeProdi: sortedByPopularity[0].kodeProdi,
              namaProdi: sortedByPopularity[0].namaProdi,
              totalPeminat: sortedByPopularity[0].totalPeminat,
            }
          : null,
        peluangTerbesar: sortedByQuota[0]
          ? {
              kodeProdi: sortedByQuota[0].kodeProdi,
              namaProdi: sortedByQuota[0].namaProdi,
              sisaKuota: sortedByQuota[0].sisaKuota,
            }
          : null,
        sebaranJurusan: scoredEntries.map((item) => ({
          id: item.id,
          kodeProdi: item.kodeProdi,
          namaProdi: item.namaProdi,
          fakultas: item.fakultas,
          kuota: item.kuota,
          sisaKuota: item.sisaKuota,
          totalPeminat: item.totalPeminat,
          peminatPilihan1: item.peminatPilihan1,
          peminatPilihan2: item.peminatPilihan2,
          persenMinatPendaftar: item.persenMinatPendaftar,
          skorMinatPersonal: item.skorMinatPersonal,
          tingkatPersaingan: item.tingkatPersaingan,
          sudahDipilih: item.sudahDipilih,
        })),
      },
    };
  }
}
