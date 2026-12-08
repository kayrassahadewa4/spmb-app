import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  JenisKelamin,
  Prisma,
  Role,
  StatusBayar,
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
  StatusValidasiBerkas,
} from '@prisma/client';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BIAYA_PER_JURUSAN } from '../common/constants/spmb.constants';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePendaftaranDto,
  DaftarUlangActionDto,
  FilterPendaftaranDto,
  UpdateKelulusanDto,
  UpdateProdiPendaftaranDto,
  VerifyDaftarUlangDto,
  VerifyPendaftaranDto,
} from './dto/pendaftaran.dto';

@Injectable()
export class PendaftaranService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreatePendaftaranDto) {
    const rawProdiIds = dto.prodiIds?.length
      ? dto.prodiIds
      : dto.prodiId
        ? [dto.prodiId]
        : [];

    if (rawProdiIds.length === 0 || rawProdiIds.length > 2) {
      throw new BadRequestException(
        'Pilih minimal 1 dan maksimal 2 jurusan keahlian SMK.',
      );
    }

    if (new Set(rawProdiIds).size !== rawProdiIds.length) {
      throw new BadRequestException(
        'Pilihan jurusan tidak boleh ganda (duplikat).',
      );
    }

    const now = new Date();
    let jalur = dto.jalurId
      ? await this.prisma.jalurSeleksi.findUnique({
          where: { id: dto.jalurId },
        })
      : await this.prisma.jalurSeleksi.findFirst({
          where: {
            isAktif: true,
            tanggalBuka: { lte: now },
            tanggalTutup: { gte: now },
          },
          orderBy: { id: 'asc' },
        });

    if (!jalur && !dto.jalurId) {
      jalur = await this.prisma.jalurSeleksi.findFirst({
        where: { isAktif: true },
        orderBy: { id: 'asc' },
      });
    }

    if (!jalur || !jalur.isAktif) {
      throw new BadRequestException(
        'Jalur seleksi tidak ditemukan atau sedang nonaktif.',
      );
    }

    if (dto.jalurId && (now < jalur.tanggalBuka || now > jalur.tanggalTutup)) {
      throw new BadRequestException(
        'Pendaftaran untuk jalur seleksi ini di luar jadwal buka–tutup yang ditetapkan.',
      );
    }

    const activeProdis = await this.prisma.programStudi.findMany({
      where: {
        id: { in: rawProdiIds },
        isAktif: true,
      },
    });
    if (activeProdis.length !== rawProdiIds.length) {
      throw new BadRequestException(
        'Salah satu jurusan SMK pilihan tidak ditemukan atau sedang nonaktif.',
      );
    }

    let pendaftar = await this.prisma.pendaftar.findUnique({
      where: { userId },
    });

    if (!pendaftar) {
      const user = await this.prisma.user?.findUnique?.({
        where: { id: userId },
      });
      if (!user) {
        throw new BadRequestException(
          'Silakan lengkapi biodata diri terlebih dahulu sebelum membuat pendaftaran.',
        );
      }

      const emailName = user.email.split('@')[0]?.replace(/[^a-zA-Z0-9 ]/g, ' ') || 'Calon Murid';
      const displayNama = emailName
        .split(' ')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      pendaftar = await this.prisma.pendaftar.create({
        data: {
          userId,
          nik: `99${String(userId).padStart(14, '0')}`,
          nisn: `99${String(userId).padStart(8, '0')}`,
          namaLengkap: displayNama || 'Calon Murid Baru',
          jenisKelamin: JenisKelamin.LAKI_LAKI,
          tempatLahir: 'Belum Diisi',
          tanggalLahir: new Date('2011-01-01T00:00:00.000Z'),
          agama: 'Belum Diisi',
          noHp: '080000000000',
          alamat: 'Mohon lengkapi alamat pada menu Biodata Diri.',
          asalSekolah: 'SMP/MTs (Lengkapi di Biodata)',
          jurusanSekolah: 'Reguler / Umum',
          tahunLulus: 2026,
          namaAyah: 'Belum Diisi',
          namaIbu: 'Belum Diisi',
          pekerjaanOrtu: 'Belum Diisi',
        },
      });
    }

    const existingRegistration = await this.prisma.pendaftaran.findFirst({
      where: {
        pendaftarId: pendaftar.id,
      },
    });
    if (existingRegistration) {
      throw new ConflictException(
        'Setiap akun pendaftar hanya dapat melakukan pendaftaran satu kali.',
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          if (typeof tx.pendaftaran?.findFirst === 'function') {
            const existingInTx = await tx.pendaftaran.findFirst({
              where: { pendaftarId: pendaftar.id },
            });
            if (existingInTx) {
              throw new ConflictException(
                'Setiap akun pendaftar hanya dapat melakukan pendaftaran satu kali.',
              );
            }
          }

          const year = now.getFullYear();
          const tempNo = `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

          const created = await tx.pendaftaran.create({
            data: {
              noPendaftaran: tempNo,
              pendaftarId: pendaftar.id,
              jalurId: jalur.id,
              prodiId: rawProdiIds[0],
              statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI,
              statusKelulusan: StatusKelulusan.PROSES_SELEKSI,
            },
          });

          const padded = String(created.id).padStart(4, '0');
          const noPendaftaran = `SPMB-${year}-${padded}`;

          await tx.pendaftaran.update({
            where: { id: created.id },
            data: { noPendaftaran },
          });

          if (typeof tx.detailPendaftaran?.createMany === 'function') {
            await tx.detailPendaftaran.createMany({
              data: rawProdiIds.map((idProdi, index) => ({
                pendaftaranId: created.id,
                prodiId: idProdi,
                pilihanKe: index + 1,
              })),
            });
          }

          return tx.pendaftaran.findUnique({
            where: { id: created.id },
            include: {
              pendaftar: true,
              jalur: true,
              prodi: true,
              detailPendaftarans: {
                include: { prodi: true },
                orderBy: { pilihanKe: 'asc' },
              },
              berkas: true,
              pembayaran: true,
              nilaiSeleksi: true,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Setiap akun pendaftar hanya dapat melakukan pendaftaran satu kali.',
        );
      }
      throw error;
    }
  }

  async findMine(userId: number) {
    const pendaftar = await this.prisma.pendaftar.findUnique({
      where: { userId },
    });
    if (!pendaftar) {
      return [];
    }

    return this.prisma.pendaftaran.findMany({
      where: { pendaftarId: pendaftar.id },
      include: {
        pendaftar: true,
        jalur: true,
        prodi: true,
        detailPendaftarans: {
          include: { prodi: true },
          orderBy: { pilihanKe: 'asc' },
        },
        berkas: {
          include: { persyaratan: true },
          orderBy: { id: 'asc' },
        },
        pembayaran: { orderBy: { createdAt: 'desc' } },
        nilaiSeleksi: true,
      },
      orderBy: { tanggalDaftar: 'desc' },
    });
  }

  async findAllAdmin(filter: FilterPendaftaranDto) {
    const search = filter.search?.trim();

    return this.prisma.pendaftaran.findMany({
      where: {
        ...(filter.jalurId ? { jalurId: filter.jalurId } : {}),
        ...(filter.prodiId
          ? {
              OR: [
                { prodiId: filter.prodiId },
                { detailPendaftarans: { some: { prodiId: filter.prodiId } } },
              ],
            }
          : {}),
        ...(filter.statusPendaftaran
          ? { statusPendaftaran: filter.statusPendaftaran }
          : {}),
        ...(filter.statusKelulusan
          ? { statusKelulusan: filter.statusKelulusan }
          : {}),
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
                {
                  pendaftar: {
                    asalSekolah: { contains: search, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        pendaftar: {
          include: {
            user: { select: { email: true } },
          },
        },
        jalur: true,
        prodi: true,
        detailPendaftarans: {
          include: { prodi: true },
          orderBy: { pilihanKe: 'asc' },
        },
        verifikator: { select: { id: true, email: true } },
        berkas: { include: { persyaratan: true } },
        pembayaran: { orderBy: { createdAt: 'desc' } },
        nilaiSeleksi: true,
      },
      orderBy: { tanggalDaftar: 'desc' },
    });
  }

  async findOneForUser(id: number, user: AuthUser) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
      include: {
        pendaftar: {
          include: {
            user: { select: { id: true, email: true } },
          },
        },
        jalur: true,
        prodi: true,
        detailPendaftarans: {
          include: { prodi: true },
          orderBy: { pilihanKe: 'asc' },
        },
        verifikator: { select: { id: true, email: true } },
        berkas: {
          include: { persyaratan: true },
          orderBy: { id: 'asc' },
        },
        pembayaran: { orderBy: { createdAt: 'desc' } },
        nilaiSeleksi: true,
      },
    });

    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }

    if (user.role !== Role.ADMIN && pendaftaran.pendaftar.userId !== user.id) {
      throw new ForbiddenException('Anda tidak berhak mengakses pendaftaran ini.');
    }

    return pendaftaran;
  }

  async updateProdi(id: number, userId: number, dto: UpdateProdiPendaftaranDto) {
    const rawProdiIds = dto.prodiIds?.length
      ? dto.prodiIds
      : dto.prodiId
        ? [dto.prodiId]
        : [];
    if (rawProdiIds.length === 0 || rawProdiIds.length > 2) {
      throw new BadRequestException('Pilih minimal 1 dan maksimal 2 jurusan SMK.');
    }
    if (new Set(rawProdiIds).size !== rawProdiIds.length) {
      throw new BadRequestException('Pilihan jurusan tidak boleh ganda (duplikat).');
    }

    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
      include: { pendaftar: true, pembayaran: true },
    });
    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }
    if (pendaftaran.pendaftar.userId !== userId) {
      throw new ForbiddenException('Akses ditolak.');
    }
    if (pendaftaran.statusPendaftaran === StatusPendaftaran.TERVERIFIKASI) {
      throw new BadRequestException(
        'Pilihan jurusan tidak dapat diubah setelah pendaftaran dinyatakan Terverifikasi.',
      );
    }

    const activeProdis = await this.prisma.programStudi.findMany({
      where: { id: { in: rawProdiIds }, isAktif: true },
    });
    if (activeProdis.length !== rawProdiIds.length) {
      throw new BadRequestException('Jurusan SMK tujuan tidak aktif.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.detailPendaftaran.deleteMany({ where: { pendaftaranId: id } });
      await tx.detailPendaftaran.createMany({
        data: rawProdiIds.map((prodiId, idx) => ({
          pendaftaranId: id,
          prodiId,
          pilihanKe: idx + 1,
        })),
      });

      const unpaidPayment = pendaftaran.pembayaran.find(
        (p) => p.statusBayar !== StatusBayar.LUNAS,
      );
      if (unpaidPayment) {
        await tx.pembayaran.update({
          where: { id: unpaidPayment.id },
          data: { jumlahBayar: BIAYA_PER_JURUSAN * rawProdiIds.length },
        });
      }

      return tx.pendaftaran.update({
        where: { id },
        data: { prodiId: rawProdiIds[0] },
        include: {
          jalur: true,
          prodi: true,
          detailPendaftarans: {
            include: { prodi: true },
            orderBy: { pilihanKe: 'asc' },
          },
          pembayaran: true,
        },
      });
    });
  }

  async submitPendaftaran(id: number, userId: number) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
      include: {
        pendaftar: true,
        berkas: true,
        pembayaran: true,
        jalur: true,
      },
    });

    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }
    if (pendaftaran.pendaftar.userId !== userId) {
      throw new ForbiddenException('Akses ditolak.');
    }
    if (pendaftaran.statusPendaftaran === StatusPendaftaran.TERVERIFIKASI) {
      throw new BadRequestException(
        'Pendaftaran sudah Terverifikasi dan tidak perlu dikirim ulang.',
      );
    }

    const wajibReqs = await this.prisma.persyaratan.findMany({
      where: { isAktif: true, wajib: true },
    });
    const uploadedCodes = new Set(pendaftaran.berkas.map((b) => b.jenisBerkas));
    const missingDocs = wajibReqs
      .filter((req) => !uploadedCodes.has(req.kode))
      .map((req) => req.nama);

    if (missingDocs.length > 0) {
      throw new BadRequestException(
        `Berkas wajib belum lengkap (${missingDocs.join(', ')}). Mohon unggah semua berkas wajib terlebih dahulu.`,
      );
    }

    const rejectedDocs = pendaftaran.berkas.filter(
      (b) => b.statusValidasi === StatusValidasiBerkas.DITOLAK,
    );
    if (rejectedDocs.length > 0) {
      throw new BadRequestException(
        'Masih terdapat berkas berstatus Ditolak. Mohon unggah ulang berkas perbaikan sebelum mengajukan verifikasi.',
      );
    }

    return this.prisma.pendaftaran.update({
      where: { id },
      data: {
        statusPendaftaran: StatusPendaftaran.MENUNGGU_VERIFIKASI,
        catatanVerifikator: null,
      },
      include: {
        jalur: true,
        prodi: true,
        detailPendaftarans: {
          include: { prodi: true },
          orderBy: { pilihanKe: 'asc' },
        },
        berkas: true,
        pembayaran: true,
      },
    });
  }

  async verifyByAdmin(
    id: number,
    adminId: number,
    dto: VerifyPendaftaranDto,
  ) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
      include: { berkas: true, pembayaran: true, detailPendaftarans: true },
    });
    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }

    if (dto.statusPendaftaran === StatusPendaftaran.TERVERIFIKASI) {
      const wajibReqs = await this.prisma.persyaratan.findMany({
        where: { isAktif: true, wajib: true },
      });
      const validMap = new Map(
        pendaftaran.berkas.map((b) => [b.jenisBerkas, b.statusValidasi]),
      );
      const incompleteOrInvalid = wajibReqs
        .filter((req) => validMap.get(req.kode) !== StatusValidasiBerkas.VALID)
        .map((req) => req.nama);
      if (incompleteOrInvalid.length > 0) {
        throw new BadRequestException(
          `Tidak dapat memverifikasi pendaftaran karena berkas wajib belum berstatus VALID (${incompleteOrInvalid.join(', ')}).`,
        );
      }

      if (
        pendaftaran.pembayaran.length === 0 &&
        typeof this.prisma.pembayaran?.create === 'function'
      ) {
        const year = new Date().getFullYear();
        const padded = String(pendaftaran.id).padStart(4, '0');
        const jumlahPilihan = Math.max(
          1,
          pendaftaran.detailPendaftarans?.length || 1,
        );
        await this.prisma.pembayaran.create({
          data: {
            pendaftaranId: pendaftaran.id,
            kodeInvoice: `INV-${year}-${padded}`,
            jumlahBayar: BIAYA_PER_JURUSAN * jumlahPilihan,
            metodePembayaran: 'TRANSFER_VA',
            statusBayar: StatusBayar.BELUM_BAYAR,
          },
        });
      }
    }

    if (
      (dto.statusPendaftaran === StatusPendaftaran.PERLU_REVISI ||
        dto.statusPendaftaran === StatusPendaftaran.DITOLAK) &&
      !dto.catatanVerifikator?.trim()
    ) {
      throw new BadRequestException(
        'Mohon sertakan catatan verifikator agar pendaftar mengetahui alasan revisi/penolakan.',
      );
    }

    return this.prisma.pendaftaran.update({
      where: { id },
      data: {
        statusPendaftaran: dto.statusPendaftaran,
        catatanVerifikator: dto.catatanVerifikator?.trim() ?? null,
        verifikatorId: adminId,
      },
      include: {
        pendaftar: true,
        jalur: true,
        prodi: true,
        detailPendaftarans: {
          include: { prodi: true },
          orderBy: { pilihanKe: 'asc' },
        },
        verifikator: { select: { id: true, email: true } },
        berkas: true,
        pembayaran: true,
        nilaiSeleksi: true,
      },
    });
  }

  async updateKelulusan(
    id: number,
    adminId: number,
    dto: UpdateKelulusanDto,
  ) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
      include: { prodi: true },
    });
    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }

    if (
      dto.statusKelulusan === StatusKelulusan.LULUS &&
      pendaftaran.statusPendaftaran !== StatusPendaftaran.TERVERIFIKASI
    ) {
      throw new BadRequestException(
        'Hanya pendaftaran berstatus TERVERIFIKASI yang dapat diluluskan.',
      );
    }

    if (
      dto.statusKelulusan === StatusKelulusan.LULUS &&
      pendaftaran.statusKelulusan !== StatusKelulusan.LULUS
    ) {
      const currentLulusCount = await this.prisma.pendaftaran.count({
        where: {
          prodiId: pendaftaran.prodiId,
          statusKelulusan: StatusKelulusan.LULUS,
          statusDaftarUlang: { not: StatusDaftarUlang.MENGUNDURKAN_DIRI },
        },
      });
      if (currentLulusCount >= pendaftaran.prodi.kuota) {
        throw new BadRequestException(
          `Kuota jurusan ${pendaftaran.prodi.namaProdi} (${pendaftaran.prodi.kuota} siswa) sudah penuh.`,
        );
      }
    }

    return this.prisma.pendaftaran.update({
      where: { id },
      data: {
        statusKelulusan: dto.statusKelulusan,
        verifikatorId: adminId,
        ...(dto.statusKelulusan !== StatusKelulusan.LULUS
          ? { statusDaftarUlang: StatusDaftarUlang.BELUM_DAFTAR_ULANG }
          : {}),
        ...(dto.catatanVerifikator !== undefined
          ? { catatanVerifikator: dto.catatanVerifikator.trim() || null }
          : {}),
      },
      include: {
        pendaftar: true,
        jalur: true,
        prodi: true,
        nilaiSeleksi: true,
      },
    });
  }

  async submitDaftarUlang(
    id: number,
    userId: number,
    dto: DaftarUlangActionDto,
    file?: Express.Multer.File,
  ) {
    const newUploadUrl = file ? `/uploads/daftar-ulang/${file.filename}` : null;
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
      include: { pendaftar: true },
    });

    if (!pendaftaran) {
      if (newUploadUrl) this.removeUploadIfPresent(newUploadUrl);
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }
    if (pendaftaran.pendaftar.userId !== userId) {
      if (newUploadUrl) this.removeUploadIfPresent(newUploadUrl);
      throw new ForbiddenException('Anda tidak berhak mengubah daftar ulang pendaftaran ini.');
    }
    if (pendaftaran.statusKelulusan !== StatusKelulusan.LULUS) {
      if (newUploadUrl) this.removeUploadIfPresent(newUploadUrl);
      throw new BadRequestException(
        'Tahap daftar ulang hanya tersedia bagi peserta yang berstatus LULUS.',
      );
    }
    if (pendaftaran.statusDaftarUlang === StatusDaftarUlang.TERKONFIRMASI) {
      if (newUploadUrl) this.removeUploadIfPresent(newUploadUrl);
      throw new BadRequestException(
        'Daftar ulang Anda sudah terkonfirmasi resmi oleh panitia sekolah.',
      );
    }

    if (dto.aksi === 'MUNDUR') {
      if (newUploadUrl) this.removeUploadIfPresent(newUploadUrl);
      return this.prisma.pendaftaran.update({
        where: { id },
        data: {
          statusDaftarUlang: StatusDaftarUlang.MENGUNDURKAN_DIRI,
          tanggalDaftarUlang: new Date(),
          catatanDaftarUlang:
            dto.catatan?.trim() || 'Mengundurkan diri dari daftar peserta diterima.',
        },
        include: {
          pendaftar: true,
          jalur: true,
          prodi: true,
          berkas: true,
          pembayaran: true,
          nilaiSeleksi: true,
        },
      });
    }

    const effectivePath = newUploadUrl || pendaftaran.buktiDaftarUlangPath;
    if (!effectivePath) {
      throw new BadRequestException(
        'Mohon unggah surat pernyataan / bukti daftar ulang (PDF, JPG, PNG, atau WEBP maksimal 5 MB).',
      );
    }

    const updated = await this.prisma.pendaftaran.update({
      where: { id },
      data: {
        statusDaftarUlang: StatusDaftarUlang.MENUNGGU_VERIFIKASI,
        tanggalDaftarUlang: new Date(),
        buktiDaftarUlangPath: effectivePath,
        catatanDaftarUlang: dto.catatan?.trim() || null,
      },
      include: {
        pendaftar: true,
        jalur: true,
        prodi: true,
        berkas: true,
        pembayaran: true,
        nilaiSeleksi: true,
      },
    });

    if (newUploadUrl && pendaftaran.buktiDaftarUlangPath) {
      this.removeUploadIfPresent(pendaftaran.buktiDaftarUlangPath);
    }

    return updated;
  }

  async verifyDaftarUlang(
    id: number,
    adminId: number,
    dto: VerifyDaftarUlangDto,
  ) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
    });
    if (!pendaftaran) {
      throw new NotFoundException('Data pendaftaran tidak ditemukan.');
    }
    if (pendaftaran.statusKelulusan !== StatusKelulusan.LULUS) {
      throw new BadRequestException(
        'Verifikasi daftar ulang hanya berlaku untuk peserta berstatus LULUS.',
      );
    }

    if (
      dto.statusDaftarUlang === StatusDaftarUlang.BELUM_DAFTAR_ULANG &&
      !dto.catatanDaftarUlang?.trim()
    ) {
      throw new BadRequestException(
        'Mohon sertakan catatan alasan jika meminta peserta mengunggah ulang berkas daftar ulang.',
      );
    }

    return this.prisma.pendaftaran.update({
      where: { id },
      data: {
        statusDaftarUlang: dto.statusDaftarUlang,
        verifikatorId: adminId,
        catatanDaftarUlang:
          dto.catatanDaftarUlang?.trim() ?? pendaftaran.catatanDaftarUlang,
      },
      include: {
        pendaftar: true,
        jalur: true,
        prodi: true,
        nilaiSeleksi: true,
      },
    });
  }

  private removeUploadIfPresent(relativeUrl: string) {
    if (!relativeUrl.startsWith('/uploads/daftar-ulang/')) return;
    const uploadRoot = process.env.UPLOAD_DIR || 'uploads';
    const fullPath = path.join(
      process.cwd(),
      uploadRoot,
      relativeUrl.replace(/^\/uploads\//, ''),
    );
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
}
