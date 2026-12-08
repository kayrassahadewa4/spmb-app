import type {
  AdminDashboardSummary,
  BerkasPendaftar,
  JalurSeleksi,
  JenisBerkasMeta,
  NilaiSeleksi,
  Pembayaran,
  PendaftarDashboardSummary,
  PendaftarProfile,
  Pendaftaran,
  Persyaratan,
  ProgramStudi,
  Role,
  StatusBayar,
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
  StatusValidasiBerkas,
  UserAccount,
} from '../types/spmb';

const API_BASE = '/api';
const REQUEST_TIMEOUT_MS = 15_000;

export interface ApiRequestOptions extends RequestInit {
  skipAuthRedirect?: boolean;
  timeoutMs?: number;
}

let unauthorizedHandler: ((message: string) => void) | null = null;
let forbiddenHandler: ((message: string) => void) | null = null;

export function setUnauthorizedHandler(handler: (message: string) => void) {
  unauthorizedHandler = handler;
}

export function setForbiddenHandler(handler: (message: string) => void) {
  forbiddenHandler = handler;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getAuthToken(): string | null {
  return sessionStorage.getItem('spmb_token') ?? localStorage.getItem('spmb_token');
}

async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  );

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Permintaan ke server melebihi batas waktu. Silakan coba lagi.', 408);
    }
    throw new ApiError('Gagal terhubung ke server backend.', 0);
  } finally {
    window.clearTimeout(timeoutId);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const errObj = data as { message?: string | string[] } | null;
    const rawMsg = errObj?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join('; ')
      : rawMsg || `Permintaan gagal (${response.status})`;

    const isCredentialCall =
      path.startsWith('/auth/login') || path.startsWith('/auth/register');
    if (response.status === 401 && !isCredentialCall && !options.skipAuthRedirect) {
      sessionStorage.removeItem('spmb_token');
      sessionStorage.removeItem('spmb_user');
      if (token && localStorage.getItem('spmb_token') === token) {
        localStorage.removeItem('spmb_token');
        localStorage.removeItem('spmb_user');
      }
      unauthorizedHandler?.(msg);
    } else if (response.status === 403 && !isCredentialCall && !options.skipAuthRedirect) {
      forbiddenHandler?.(msg);
    }

    throw new ApiError(msg, response.status);
  }

  return data as T;
}

export const authApi = {
  register: (payload: { email: string; password: string }) =>
    request<{ accessToken: string; user: UserAccount }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ accessToken: string; user: UserAccount }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: (skipAuthRedirect = false) =>
    request<UserAccount>('/auth/me', { skipAuthRedirect }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const usersApi = {
  list: (params?: { role?: Role; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.role) q.set('role', params.role);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<UserAccount[]>(`/users${qs ? `?${qs}` : ''}`);
  },
  create: (payload: { email: string; password: string; role: Role; isActive?: boolean }) =>
    request<UserAccount>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateStatus: (id: number, isActive: boolean) =>
    request<UserAccount>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
};

export const pendaftarApi = {
  getMine: () => request<PendaftarProfile | null>('/pendaftar/me'),
  upsertMine: (payload: Omit<PendaftarProfile, 'id' | 'userId' | 'user'>) =>
    request<PendaftarProfile>('/pendaftar/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const jalurApi = {
  listActive: () => request<JalurSeleksi[]>('/jalur-seleksi/active'),
  listAdmin: () => request<JalurSeleksi[]>('/jalur-seleksi'),
  create: (payload: Omit<JalurSeleksi, 'id' | '_count'>) =>
    request<JalurSeleksi>('/jalur-seleksi', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Omit<JalurSeleksi, 'id' | '_count'>>) =>
    request<JalurSeleksi>(`/jalur-seleksi/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    request<{ message: string }>(`/jalur-seleksi/${id}`, {
      method: 'DELETE',
    }),
};

export const prodiApi = {
  listActive: () => request<ProgramStudi[]>('/program-studi/active'),
  getDetail: (id: number) =>
    request<{ jurusan: ProgramStudi; rekomendasi: ProgramStudi[] }>(
      `/program-studi/${id}`,
    ),
  listAdmin: () => request<ProgramStudi[]>('/program-studi'),
  create: (
    payload: Omit<
      ProgramStudi,
      | 'id'
      | '_count'
      | 'totalPeminat'
      | 'terisiLulus'
      | 'sisaKuota'
      | 'skorKecocokan'
      | 'persenKecocokan'
      | 'kataKunciCocok'
    >,
  ) =>
    request<ProgramStudi>('/program-studi', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: number,
    payload: Partial<
      Omit<
        ProgramStudi,
        | 'id'
        | '_count'
        | 'totalPeminat'
        | 'terisiLulus'
        | 'sisaKuota'
        | 'skorKecocokan'
        | 'persenKecocokan'
        | 'kataKunciCocok'
      >
    >,
  ) =>
    request<ProgramStudi>(`/program-studi/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    request<{ message: string }>(`/program-studi/${id}`, {
      method: 'DELETE',
    }),
  uploadVideo: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ videoUrl: string; filename: string; size: number }>(
      '/program-studi/upload-video',
      {
        method: 'POST',
        body: form,
        timeoutMs: 120_000,
      },
    );
  },
};

export const persyaratanApi = {
  listActive: () => request<Persyaratan[]>('/persyaratan/active'),
  listAdmin: () => request<Persyaratan[]>('/persyaratan'),
  create: (payload: Omit<Persyaratan, 'id' | '_count'>) =>
    request<Persyaratan>('/persyaratan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Omit<Persyaratan, 'id' | '_count'>>) =>
    request<Persyaratan>(`/persyaratan/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    request<{ message: string }>(`/persyaratan/${id}`, {
      method: 'DELETE',
    }),
};

export const pendaftaranApi = {
  create: (payload: { jalurId?: number; prodiId?: number; prodiIds?: number[] }) =>
    request<Pendaftaran>('/pendaftaran', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listMine: () => request<Pendaftaran[]>('/pendaftaran/my'),
  listAdmin: (params?: {
    jalurId?: number;
    prodiId?: number;
    statusPendaftaran?: StatusPendaftaran;
    statusKelulusan?: StatusKelulusan;
    search?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.jalurId) q.set('jalurId', String(params.jalurId));
    if (params?.prodiId) q.set('prodiId', String(params.prodiId));
    if (params?.statusPendaftaran) q.set('statusPendaftaran', params.statusPendaftaran);
    if (params?.statusKelulusan) q.set('statusKelulusan', params.statusKelulusan);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<Pendaftaran[]>(`/pendaftaran${qs ? `?${qs}` : ''}`);
  },
  getOne: (id: number) => request<Pendaftaran>(`/pendaftaran/${id}`),
  updateProdi: (id: number, prodiIds: number[]) =>
    request<Pendaftaran>(`/pendaftaran/${id}/prodi`, {
      method: 'PATCH',
      body: JSON.stringify({ prodiIds }),
    }),
  submit: (id: number) =>
    request<Pendaftaran>(`/pendaftaran/${id}/submit`, {
      method: 'POST',
    }),
  verify: (
    id: number,
    payload: { statusPendaftaran: StatusPendaftaran; catatanVerifikator?: string },
  ) =>
    request<Pendaftaran>(`/pendaftaran/${id}/verifikasi`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateKelulusan: (
    id: number,
    payload: { statusKelulusan: StatusKelulusan; catatanVerifikator?: string },
  ) =>
    request<Pendaftaran>(`/pendaftaran/${id}/kelulusan`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  submitDaftarUlang: (
    id: number,
    payload: { aksi: 'KONFIRMASI' | 'MUNDUR'; catatan?: string; file?: File },
  ) => {
    const form = new FormData();
    form.append('aksi', payload.aksi);
    if (payload.catatan) form.append('catatan', payload.catatan);
    if (payload.file) form.append('file', payload.file);
    return request<Pendaftaran>(`/pendaftaran/${id}/daftar-ulang`, {
      method: 'POST',
      body: form,
    });
  },
  verifyDaftarUlang: (
    id: number,
    payload: { statusDaftarUlang: StatusDaftarUlang; catatanDaftarUlang?: string },
  ) =>
    request<Pendaftaran>(`/pendaftaran/${id}/daftar-ulang/verifikasi`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const berkasApi = {
  getJenis: () => request<JenisBerkasMeta[]>('/berkas/jenis'),
  upload: (pendaftaranId: number, jenisBerkas: string, file: File) => {
    const form = new FormData();
    form.append('jenisBerkas', jenisBerkas);
    form.append('file', file);
    return request<BerkasPendaftar>(`/berkas/upload/${pendaftaranId}`, {
      method: 'POST',
      body: form,
    });
  },
  validate: (
    berkasId: number,
    payload: { statusValidasi: StatusValidasiBerkas; keteranganTolak?: string },
  ) =>
    request<BerkasPendaftar>(`/berkas/${berkasId}/validasi`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const pembayaranApi = {
  getMetode: () => request<Array<{ kode: string; label: string }>>('/pembayaran/metode'),
  listMine: () => request<Pembayaran[]>('/pembayaran/my'),
  startEPayment: (pembayaranId: number, metodePembayaran?: string) =>
    request<Pembayaran>(`/pembayaran/${pembayaranId}/mulai`, {
      method: 'POST',
      body: JSON.stringify(metodePembayaran ? { metodePembayaran } : {}),
    }),
  confirmEPayment: (pembayaranId: number, metodePembayaran?: string) =>
    request<Pembayaran>(`/pembayaran/${pembayaranId}/konfirmasi`, {
      method: 'POST',
      body: JSON.stringify(metodePembayaran ? { metodePembayaran } : {}),
    }),
  timeoutEPayment: (pembayaranId: number) =>
    request<Pembayaran>(`/pembayaran/${pembayaranId}/timeout`, {
      method: 'POST',
    }),
  resetTimerEPayment: (pembayaranId: number) =>
    request<Pembayaran>(`/pembayaran/${pembayaranId}/reset-timer`, {
      method: 'POST',
    }),
  uploadBukti: (pembayaranId: number, metodePembayaran: string, file: File) => {
    const form = new FormData();
    form.append('metodePembayaran', metodePembayaran);
    form.append('file', file);
    return request<Pembayaran>(`/pembayaran/${pembayaranId}/upload-bukti`, {
      method: 'POST',
      body: form,
    });
  },
  listAdmin: (params?: { statusBayar?: StatusBayar; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.statusBayar) q.set('statusBayar', params.statusBayar);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<Pembayaran[]>(`/pembayaran${qs ? `?${qs}` : ''}`);
  },
  verify: (pembayaranId: number, statusBayar: 'LUNAS' | 'DITOLAK' | 'GAGAL') =>
    request<Pembayaran>(`/pembayaran/${pembayaranId}/verifikasi`, {
      method: 'PATCH',
      body: JSON.stringify({ statusBayar }),
    }),
};

export const nilaiApi = {
  getBobot: () => request<{ rapor: number; cbt: number; wawancara: number }>('/nilai-seleksi/bobot'),
  listAdmin: (params?: { prodiId?: number; jalurId?: number; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.prodiId) q.set('prodiId', String(params.prodiId));
    if (params?.jalurId) q.set('jalurId', String(params.jalurId));
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<Pendaftaran[]>(`/nilai-seleksi${qs ? `?${qs}` : ''}`);
  },
  upsert: (
    pendaftaranId: number,
    payload: {
      nilaiRapor: number;
      nilaiUjianCbt: number;
      nilaiWawancara: number;
      catatanPenguji?: string;
    },
  ) =>
    request<NilaiSeleksi>(`/nilai-seleksi/${pendaftaranId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  batchKelulusan: (payload: { prodiId: number; cadanganLimit?: number }) =>
    request<{
      message: string;
      totalKandidatDinilai: number;
      kuotaProdi: number;
      lulusCount: number;
      cadanganCount: number;
      tidakLulusCount: number;
    }>('/nilai-seleksi/batch-kelulusan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  promosiCadangan: (prodiId: number) =>
    request<{
      message: string;
      prodiNama: string;
      sisaKuotaSebelumnya: number;
      dipromosikanCount: number;
      sisaCadangan: number;
      promotedStudents: Array<{ id: number; noPendaftaran: string; namaLengkap: string; nilaiAkhir: number }>;
    }>('/nilai-seleksi/promosi-cadangan', {
      method: 'POST',
      body: JSON.stringify({ prodiId }),
    }),
};

export const dashboardApi = {
  getAdmin: () => request<AdminDashboardSummary>('/dashboard/admin'),
  getPendaftar: () => request<PendaftarDashboardSummary>('/dashboard/pendaftar'),
};
