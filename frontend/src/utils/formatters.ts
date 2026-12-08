export function formatRupiah(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  if (num === 0) return 'Gratis (Rp 0)';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatTanggal(value: string | null | undefined, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(date);
}

export function formatDateInput(value: string | null | undefined): string {
  if (!value) return '';
  return value.slice(0, 10);
}

export function formatStatusPendaftaran(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'Draf Belum Dikirim',
    MENUNGGU_VERIFIKASI: 'Menunggu Verifikasi',
    PERLU_REVISI: 'Perlu Revisi Berkas',
    TERVERIFIKASI: 'Terverifikasi',
    DITOLAK: 'Ditolak',
  };
  return map[status] ?? status;
}

export function formatStatusKelulusan(status: string): string {
  const map: Record<string, string> = {
    PROSES_SELEKSI: 'Dalam Proses Seleksi',
    LULUS: 'Dinyatakan Lulus',
    CADANGAN: 'Cadangan',
    TIDAK_LULUS: 'Tidak Lulus',
  };
  return map[status] ?? status;
}

export function formatStatusDaftarUlang(status: string): string {
  const map: Record<string, string> = {
    BELUM_DAFTAR_ULANG: 'Belum Daftar Ulang',
    MENUNGGU_VERIFIKASI: 'Daftar Ulang Menunggu Cek',
    TERKONFIRMASI: 'Daftar Ulang Selesai',
    MENGUNDURKAN_DIRI: 'Mengundurkan Diri',
  };
  return map[status] ?? status;
}

export function formatStatusBerkas(status: string): string {
  const map: Record<string, string> = {
    MENUNGGU: 'Menunggu Pemeriksaan',
    VALID: 'Valid',
    DITOLAK: 'Ditolak',
  };
  return map[status] ?? status;
}

export function formatStatusBayar(status: string): string {
  const map: Record<string, string> = {
    BELUM_BAYAR: 'Kode Terbit (Belum Diajukan)',
    MENUNGGU_KONFIRMASI: 'Menunggu Konfirmasi Admin',
    LUNAS: 'Lunas (Terkonfirmasi)',
    DITOLAK: 'Ditolak Admin',
    GAGAL: 'Gagal (Kedaluwarsa)',
  };
  return map[status] ?? status;
}

export function formatMetodeBayar(metode: string): string {
  const map: Record<string, string> = {
    TRANSFER_VA: 'Virtual Account Bank',
    QRIS: 'QRIS Resmi Sekolah',
    E_WALLET: 'Dompet Digital (GoPay / OVO / DANA)',
    TELLER_BANK: 'Loket Tata Usaha Sekolah',
    BEBAS_BIAYA: 'Bebas Biaya Pendaftaran',
    BEBAS_BIAYA_AFIRMASI: 'Bebas Biaya (Afirmasi / PIP)',
  };
  return map[metode] ?? metode;
}

export function formatJenisBerkas(kode: string): string {
  const map: Record<string, string> = {
    PAS_FOTO: 'Pas Foto 3x4',
    KTP_KARTU_PELAJAR: 'KIA / Kartu Pelajar / Akta',
    KARTU_KELUARGA: 'Kartu Keluarga (KK)',
    IJAZAH_SKL: 'Ijazah SMP / SKL',
    RAPOR: 'Rapor SMP/MTs Semester 1–5',
    SERTIFIKAT_PRESTASI: 'Sertifikat Prestasi / PIP',
  };
  return map[kode] ?? kode;
}

export function formatUkuranKb(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(1).replace(/\.0$/, '')} MB`;
  }
  return `${kb} KB`;
}

export function validateFileAgainstRequirement(
  file: File,
  formatDiizinkan = 'pdf,jpg,jpeg,png,webp',
  ukuranMaksimalKb = 5120,
): string | null {
  const allowed = formatDiizinkan
    .split(',')
    .map((f) => f.trim().toLowerCase().replace(/^\./, ''))
    .filter(Boolean);
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (allowed.length > 0 && !allowed.includes(ext)) {
    return `Format file ".${ext || '?'}" tidak sesuai syarat. Gunakan: ${allowed.join(', ').toUpperCase()}.`;
  }

  const maxBytes = ukuranMaksimalKb * 1024;
  if (file.size > maxBytes) {
    return `Ukuran file (${(file.size / 1024).toFixed(0)} KB) melebihi batas maksimal ${formatUkuranKb(ukuranMaksimalKb)}.`;
  }

  return null;
}

export function validateUploadFile(file: File): string | null {
  return validateFileAgainstRequirement(file, 'pdf,jpg,jpeg,png,webp', 5120);
}

/**
 * Meringkas deskripsi panjang profil jurusan secara otomatis di sisi klien (JS).
 */
export function summarizeProfileDescription(
  description: string | null | undefined,
  maxSentences = 2,
  maxChars = 220,
): {
  summary: string;
  highlights: string[];
  wordCount: number;
  hasMore: boolean;
} {
  const clean = (description || '').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return {
      summary: 'Profil konsentrasi keahlian SMK Tunas Media.',
      highlights: [],
      wordCount: 0,
      hasMore: false,
    };
  }

  const words = clean.split(' ');
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let summary = sentences.slice(0, maxSentences).join(' ');
  if (summary.length > maxChars) {
    summary = `${summary.slice(0, maxChars).trimEnd()}…`;
  }

  const highlights = sentences.slice(0, 3).map((s) =>
    s.length > 130 ? `${s.slice(0, 127).trimEnd()}…` : s,
  );

  return {
    summary,
    highlights,
    wordCount: words.length,
    hasMore: clean.length > summary.length,
  };
}
