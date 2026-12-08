export type Role = 'ADMIN' | 'PENDAFTAR';

export type JenisKelamin = 'LAKI_LAKI' | 'PEREMPUAN';

export type StatusPendaftaran =
  | 'DRAFT'
  | 'MENUNGGU_VERIFIKASI'
  | 'PERLU_REVISI'
  | 'TERVERIFIKASI'
  | 'DITOLAK';

export type StatusKelulusan =
  | 'PROSES_SELEKSI'
  | 'LULUS'
  | 'CADANGAN'
  | 'TIDAK_LULUS';

export type StatusDaftarUlang =
  | 'BELUM_DAFTAR_ULANG'
  | 'MENUNGGU_VERIFIKASI'
  | 'TERKONFIRMASI'
  | 'MENGUNDURKAN_DIRI';

export type StatusValidasiBerkas = 'MENUNGGU' | 'VALID' | 'DITOLAK';

export type StatusBayar =
  | 'BELUM_BAYAR'
  | 'MENUNGGU_KONFIRMASI'
  | 'LUNAS'
  | 'DITOLAK'
  | 'GAGAL';

export interface UserAccount {
  id: number;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  pendaftar?: PendaftarProfile | null;
}

export interface PendaftarProfile {
  id: number;
  userId: number;
  nik: string;
  nisn: string;
  namaLengkap: string;
  jenisKelamin: JenisKelamin;
  tempatLahir: string;
  tanggalLahir: string;
  agama: string;
  noHp: string;
  alamat: string;
  asalSekolah: string;
  jurusanSekolah: string;
  tahunLulus: number;
  namaAyah: string;
  namaIbu: string;
  pekerjaanOrtu: string;
  user?: {
    id: number;
    email: string;
    isActive?: boolean;
  };
}

export interface JalurSeleksi {
  id: number;
  kodeJalur: string;
  namaJalur: string;
  tahunAkademik: string;
  biayaPendaftaran: string | number;
  tanggalBuka: string;
  tanggalTutup: string;
  isAktif: boolean;
  _count?: {
    pendaftarans: number;
  };
}

export interface ProgramStudi {
  id: number;
  kodeProdi: string;
  namaProdi: string;
  jenjang: string;
  fakultas: string;
  kuota: number;
  deskripsi?: string;
  fotoUrl?: string | null;
  videoUrl?: string | null;
  kataKunciMinat?: string;
  isAktif: boolean;
  totalPeminat?: number;
  terisiLulus?: number;
  sisaKuota?: number;
  skorKecocokan?: number;
  persenKecocokan?: number;
  kataKunciCocok?: string[];
  _count?: {
    pendaftarans: number;
    detailPendaftarans?: number;
  };
}

export interface Persyaratan {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string;
  wajib: boolean;
  formatDiizinkan: string;
  ukuranMaksimalKb: number;
  urutan: number;
  isAktif: boolean;
  _count?: {
    berkas: number;
  };
}

export interface DetailPendaftaran {
  id: number;
  pendaftaranId: number;
  prodiId: number;
  pilihanKe: number;
  prodi?: ProgramStudi;
}

export interface BerkasPendaftar {
  id: number;
  pendaftaranId: number;
  persyaratanId?: number | null;
  jenisBerkas: string;
  filePath: string;
  statusValidasi: StatusValidasiBerkas;
  keteranganTolak?: string | null;
  uploadedAt: string;
  persyaratan?: Persyaratan | null;
}

export interface JenisBerkasMeta {
  id?: number;
  kode: string;
  nama: string;
  label: string;
  deskripsi?: string;
  wajib: boolean;
  formatDiizinkan: string;
  ukuranMaksimalKb: number;
  urutan?: number;
  keterangan: string;
}

export interface Pembayaran {
  id: number;
  pendaftaranId: number;
  kodeInvoice: string;
  jumlahBayar: string | number;
  metodePembayaran: string;
  buktiBayarPath?: string | null;
  statusBayar: StatusBayar;
  waktuBayar?: string | null;
  expiredAt?: string | null;
  createdAt: string;
  pendaftaran?: Pendaftaran;
}

export interface NilaiSeleksi {
  id: number;
  pendaftaranId: number;
  nilaiRapor: string | number;
  nilaiUjianCbt: string | number;
  nilaiWawancara: string | number;
  nilaiAkhir: string | number;
  catatanPenguji?: string | null;
}

export interface Pendaftaran {
  id: number;
  noPendaftaran: string;
  pendaftarId: number;
  jalurId: number;
  prodiId: number;
  verifikatorId?: number | null;
  statusPendaftaran: StatusPendaftaran;
  statusKelulusan: StatusKelulusan;
  statusDaftarUlang: StatusDaftarUlang;
  tanggalDaftarUlang?: string | null;
  buktiDaftarUlangPath?: string | null;
  catatanDaftarUlang?: string | null;
  catatanVerifikator?: string | null;
  tanggalDaftar: string;
  pendaftar?: PendaftarProfile;
  jalur?: JalurSeleksi;
  prodi?: ProgramStudi;
  detailPendaftarans?: DetailPendaftaran[];
  verifikator?: { id: number; email: string } | null;
  berkas?: BerkasPendaftar[];
  pembayaran?: Pembayaran[];
  nilaiSeleksi?: NilaiSeleksi | null;
}

export interface RekomendasiJurusanItem {
  id: number;
  kodeProdi: string;
  namaProdi: string;
  fakultas: string;
  fotoUrl: string | null;
  kuota: number;
  sisaKuota: number;
  skorKecocokanPersonal: number;
  totalPeminat: number;
  peminatPilihan1: number;
  peminatPilihan2: number;
  persenMinatPendaftar: number;
  tingkatPersaingan: 'Rendah' | 'Sedang' | 'Tinggi';
  sudahDipilih: boolean;
  alasanRekomendasi: string;
  kataKunciUtama: string[];
}

export interface StatistikMinatJurusanItem {
  id: number;
  kodeProdi: string;
  namaProdi: string;
  fakultas: string;
  kuota: number;
  sisaKuota: number;
  totalPeminat: number;
  peminatPilihan1: number;
  peminatPilihan2: number;
  persenMinatPendaftar: number;
  skorMinatPersonal: number;
  tingkatPersaingan: 'Rendah' | 'Sedang' | 'Tinggi';
  sudahDipilih: boolean;
}

export interface RekomendasiPersonalPendaftar {
  ringkasanProfilMinat: string;
  dimensiMinat: Array<{
    kodeProdi: string;
    namaBidang: string;
    skorMinat: number;
  }>;
  rekomendasiUtama: RekomendasiJurusanItem[];
  statistikMinatPendaftar: {
    totalPilihanTercatat: number;
    totalPendaftarMemilih: number;
    jurusanTerpopuler: {
      kodeProdi: string;
      namaProdi: string;
      totalPeminat: number;
    } | null;
    peluangTerbesar: {
      kodeProdi: string;
      namaProdi: string;
      sisaKuota: number;
    } | null;
    sebaranJurusan: StatistikMinatJurusanItem[];
  };
}

export interface PendaftarDashboardSummary {
  hasBiodata: boolean;
  pendaftar: PendaftarProfile | null;
  pendaftarans: Pendaftaran[];
  steps: Array<{
    step: number;
    judul: string;
    selesai: boolean;
    keterangan: string;
  }>;
  rekomendasiPersonal?: RekomendasiPersonalPendaftar | null;
}

export interface AdminDashboardSummary {
  kpi: {
    totalAkunPendaftar: number;
    totalPendaftaran: number;
    menungguVerifikasi: number;
    perluRevisi: number;
    terverifikasi: number;
    lulusTotal: number;
    totalKuota: number;
    pembayaranPending: number;
    totalPemasukanLunas: number;
  };
  statistik: {
    statusPendaftaran: Record<StatusPendaftaran, number>;
    statusKelulusan: Record<StatusKelulusan, number>;
    statusDaftarUlang: Record<StatusDaftarUlang, number>;
    statusBerkas: Record<StatusValidasiBerkas, number>;
    statusPembayaran: Record<StatusBayar, { jumlah: number; nominal: number }>;
    nilai: {
      totalDinilai: number;
      rataRataNilaiAkhir: number;
      nilaiTertinggi: number;
    };
    trenHarian: Array<{
      tanggal: string;
      label: string;
      jumlah: number;
      kumulatif: number;
    }>;
  };
  sebaranProdi: Array<{
    id: number;
    kodeProdi: string;
    namaProdi: string;
    jenjang: string;
    fakultas: string;
    kuota: number;
    totalPeminat: number;
    terisiLulus: number;
    isAktif: boolean;
  }>;
  sebaranJalur: Array<{
    id: number;
    kodeJalur: string;
    namaJalur: string;
    tahunAkademik: string;
    biayaPendaftaran: number;
    totalPendaftar: number;
    isAktif: boolean;
  }>;
  antrianVerifikasi: Pendaftaran[];
  antrianPembayaran: Pembayaran[];
}
