<script setup lang="ts">
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Printer,
  RefreshCw,
  Send,
  Upload,
} from 'lucide-vue-next';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
} from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import SchoolLogo from '../../components/SchoolLogo.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, pembayaranApi, pendaftaranApi } from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type { Pembayaran, Pendaftaran } from '../../types/spmb';
import {
  formatJenisBerkas,
  formatMetodeBayar,
  formatRupiah,
  formatTanggal,
  validateUploadFile,
} from '../../utils/formatters';

const toastStore = useToastStore();

const loading = ref(true);
const invoices = ref<Pembayaran[]>([]);
const myRegistrations = ref<Pendaftaran[]>([]);
const metodeList = ref<Array<{ kode: string; label: string }>>([]);
const selectedMetode = reactive<Record<number, string>>({});
const selectedProofFile = reactive<Record<number, File | null>>({});
const processingId = ref<number | null>(null);
const printingInvoiceId = ref<number | null>(null);
const nowMs = ref(Date.now());
const timeoutTriggeredIds = new Set<number>();

let intervalHandle: number | null = null;

function getRemainingSeconds(inv: Pembayaran): number {
  if (!inv.expiredAt) return 600;
  const diff = Math.floor((new Date(inv.expiredAt).getTime() - nowMs.value) / 1000);
  return Math.max(0, diff);
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function printReceipt(invoiceId: number) {
  printingInvoiceId.value = invoiceId;
  await nextTick();
  const cleanup = () => {
    printingInvoiceId.value = null;
  };
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
}

async function ensureTimersForVerifiedInvoices(list: Pembayaran[]) {
  for (const inv of list) {
    if (
      inv.pendaftaran?.statusPendaftaran === 'TERVERIFIKASI' &&
      inv.statusBayar === 'BELUM_BAYAR' &&
      !inv.expiredAt
    ) {
      try {
        const started = await pembayaranApi.startEPayment(
          inv.id,
          selectedMetode[inv.id] || inv.metodePembayaran,
        );
        const idx = invoices.value.findIndex((i) => i.id === inv.id);
        if (idx >= 0) invoices.value[idx] = started;
      } catch {
        // Silent if session could not auto-start
      }
    }
  }
}

async function loadData() {
  loading.value = true;
  try {
    const [list, regs, metodes] = await Promise.all([
      pembayaranApi.listMine(),
      pendaftaranApi.listMine(),
      pembayaranApi.getMetode(),
    ]);
    invoices.value = list;
    myRegistrations.value = regs;
    metodeList.value = metodes;
    for (const inv of list) {
      if (!selectedMetode[inv.id]) {
        selectedMetode[inv.id] =
          metodes.some((m) => m.kode === inv.metodePembayaran)
            ? inv.metodePembayaran
            : metodes[0]?.kode || 'TRANSFER_VA';
      }
    }
    await ensureTimersForVerifiedInvoices(list);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat data checkout & pembayaran.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await loadData();
  intervalHandle = window.setInterval(async () => {
    nowMs.value = Date.now();
    for (const inv of invoices.value) {
      if (
        inv.pendaftaran?.statusPendaftaran === 'TERVERIFIKASI' &&
        inv.statusBayar === 'BELUM_BAYAR' &&
        inv.expiredAt &&
        getRemainingSeconds(inv) === 0 &&
        !timeoutTriggeredIds.has(inv.id)
      ) {
        timeoutTriggeredIds.add(inv.id);
        try {
          const failed = await pembayaranApi.timeoutEPayment(inv.id);
          const idx = invoices.value.findIndex((x) => x.id === inv.id);
          if (idx >= 0) invoices.value[idx] = failed;
          toastStore.show(
            'Waktu pembayaran 10 menit telah habis. Status pembayaran menjadi Gagal.',
            'error',
          );
        } catch {
          // ignore
        }
      }
    }
  }, 1000);
});

onBeforeUnmount(() => {
  if (intervalHandle !== null) {
    window.clearInterval(intervalHandle);
  }
});

function handleProofFileChange(invoiceId: number, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  if (!file) {
    selectedProofFile[invoiceId] = null;
    return;
  }
  const err = validateUploadFile(file);
  if (err) {
    toastStore.show(err, 'error');
    input.value = '';
    selectedProofFile[invoiceId] = null;
    return;
  }
  selectedProofFile[invoiceId] = file;
}

async function handleSubmitPayment(inv: Pembayaran) {
  processingId.value = inv.id;
  try {
    const metode = selectedMetode[inv.id] || inv.metodePembayaran || 'TRANSFER_VA';
    const proofFile = selectedProofFile[inv.id];
    if (proofFile) {
      await pembayaranApi.uploadBukti(inv.id, metode, proofFile);
      selectedProofFile[inv.id] = null;
    } else {
      await pembayaranApi.confirmEPayment(inv.id, metode);
    }
    toastStore.show(
      'Pengajuan pembayaran berhasil dikirim! Admin akan segera memeriksa dan mengonfirmasi pembayaran Anda.',
      'success',
    );
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengajukan pembayaran.',
      'error',
    );
    await loadData();
  } finally {
    processingId.value = null;
  }
}

async function handleResetTimer(inv: Pembayaran) {
  processingId.value = inv.id;
  try {
    timeoutTriggeredIds.delete(inv.id);
    const refreshed = await pembayaranApi.resetTimerEPayment(inv.id);
    const idx = invoices.value.findIndex((x) => x.id === inv.id);
    if (idx >= 0) invoices.value[idx] = refreshed;
    toastStore.show('Sesi pembayaran 10 menit baru siap digunakan. Silakan ajukan pembayaran.', 'info');
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengulang sesi pembayaran.',
      'error',
    );
  } finally {
    processingId.value = null;
  }
}

const isAnyVerified = computed(() =>
  invoices.value.some((i) => i.pendaftaran?.statusPendaftaran === 'TERVERIFIKASI'),
);

const unverifiedRegistrations = computed(() =>
  myRegistrations.value.filter((r) => r.statusPendaftaran !== 'TERVERIFIKASI'),
);
</script>

<template>
  <AppLayout>
    <div class="no-print flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>Checkout &amp; Simulasi E-Payment SPMB</h1>
        <p class="text-muted">
          Tinjau ringkasan pilihan jurusan, status berkas, status verifikasi, dan selesaikan biaya pendaftaran Rp 50.000 per jurusan.
        </p>
      </div>
      <span
        v-if="!loading && (invoices.length > 0 || myRegistrations.length > 0)"
        class="rounded-full px-3 py-1 text-xs font-bold"
        :class="
          isAnyVerified
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-800 border border-amber-200'
        "
      >
        {{
          isAnyVerified
            ? 'Kode Pembayaran Terbit (Terverifikasi Admin)'
            : 'Menunggu Verifikasi Data oleh Admin'
        }}
      </span>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat ringkasan checkout &amp; invoice...</p>

    <div
      v-else-if="invoices.length === 0 && myRegistrations.length === 0"
      class="callout callout-warn mt-4"
    >
      <AlertCircle :size="20" aria-hidden="true" />
      <div>
        <strong>Belum Ada Data Pendaftaran</strong>
        <p class="mt-1">Pilih jurusan terlebih dahulu pada halaman Jurusan atau Pendaftaran.</p>
        <router-link to="/jurusan" class="btn btn-primary btn-sm mt-2">
          Pilih Jurusan SMK
        </router-link>
      </div>
    </div>

    <!-- Pendaftaran sudah dibuat tetapi BELUM diverifikasi Admin -> Kode pembayaran belum diterbitkan -->
    <div v-else-if="invoices.length === 0 && unverifiedRegistrations.length > 0" class="flex flex-col gap-6 mt-6">
      <article
        v-for="reg in unverifiedRegistrations"
        :key="reg.id"
        class="card border-t-4 border-amber-500"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span class="mono text-base font-extrabold text-[var(--brand-primary)]">{{ reg.noPendaftaran }}</span>
            <p class="text-sm text-muted mt-0.5">
              {{ reg.pendaftar?.namaLengkap }} · {{ reg.jalur?.namaJalur }}
            </p>
          </div>
          <StatusBadge :status="reg.statusPendaftaran" kind="pendaftaran" />
        </div>

        <div class="mt-5 rounded-xl border border-amber-200 bg-amber-50/80 p-4">
          <div class="flex items-start gap-2.5 text-sm text-amber-900">
            <Clock :size="20" class="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <strong>Kode Pembayaran Belum Diterbitkan (Menunggu Verifikasi Admin)</strong>
              <p class="mt-1 text-xs leading-relaxed">
                Sesuai alur SPMB SMK Tunas Media, <strong>kode pembayaran (Invoice &amp; Virtual Account)</strong>
                hanya muncul setelah Admin memverifikasi data dan seluruh berkas wajib Anda berstatus
                <strong>Terverifikasi</strong>. Setelah kode muncul, Anda dapat mengajukan pembayaran untuk dikonfirmasi oleh Admin.
              </p>
              <p v-if="reg.catatanVerifikator" class="mt-2 text-xs font-semibold text-amber-950">
                Catatan Admin: {{ reg.catatanVerifikator }}
              </p>
            </div>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <router-link to="/pendaftar/berkas" class="btn btn-primary btn-sm">
              Lengkapi / Cek Status Berkas
            </router-link>
            <router-link to="/pendaftar" class="btn btn-secondary btn-sm">
              Kembali ke Beranda Pendaftar
            </router-link>
          </div>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div class="lg:col-span-6 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
            <h2 class="text-sm font-bold uppercase tracking-wide text-muted mb-2">
              Estimasi Tagihan Setelah Verifikasi
            </h2>
            <ul class="flex flex-col gap-1.5 text-sm" role="list">
              <template v-if="reg.detailPendaftarans?.length">
                <li
                  v-for="det in reg.detailPendaftarans"
                  :key="det.id"
                  class="flex items-center justify-between gap-2"
                >
                  <span>
                    <strong>Pilihan {{ det.pilihanKe }}:</strong>
                    {{ det.prodi?.namaProdi }} ({{ det.prodi?.kodeProdi }})
                  </span>
                  <span class="mono text-xs font-bold tabular">Rp 50.000</span>
                </li>
              </template>
              <li v-else class="flex items-center justify-between gap-2">
                <span>
                  <strong>Pilihan 1:</strong>
                  {{ reg.prodi?.namaProdi }} ({{ reg.prodi?.kodeProdi }})
                </span>
                <span class="mono text-xs font-bold tabular">Rp 50.000</span>
              </li>
            </ul>
            <div class="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-3">
              <span class="text-sm font-bold">Estimasi Total</span>
              <strong class="text-lg tabular text-[var(--brand-primary)]">
                {{ formatRupiah((reg.detailPendaftarans?.length || 1) * 50000) }}
              </strong>
            </div>
          </div>

          <div class="lg:col-span-6 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
            <div class="flex items-center justify-between gap-2 mb-2">
              <h2 class="text-sm font-bold uppercase tracking-wide text-muted">
                Status Berkas Saat Ini
              </h2>
              <span class="text-xs font-semibold text-muted">
                {{ reg.berkas?.length ?? 0 }} dokumen diunggah
              </span>
            </div>
            <ul v-if="reg.berkas?.length" class="flex flex-col gap-1.5 text-xs" role="list">
              <li
                v-for="doc in reg.berkas"
                :key="doc.id"
                class="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-[var(--border-color)]"
              >
                <span class="font-semibold">{{ doc.persyaratan?.nama || formatJenisBerkas(doc.jenisBerkas) }}</span>
                <StatusBadge :status="doc.statusValidasi" kind="berkas" />
              </li>
            </ul>
            <p v-else class="text-xs text-muted">Belum ada berkas yang diunggah.</p>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="flex flex-col gap-6 mt-6">
      <article
        v-for="inv in invoices"
        :key="inv.id"
        class="card border-t-4 border-[var(--brand-primary)]"
        :class="{ 'no-print': printingInvoiceId !== null && printingInvoiceId !== inv.id }"
      >
        <!-- Kop Kuitansi Cetak -->
        <div class="receipt-kop">
          <div class="flex items-center gap-3">
            <SchoolLogo :size="44" />
            <div>
              <strong class="receipt-school">SMK TUNAS MEDIA</strong>
              <p class="text-xs text-muted">KUITANSI PEMBAYARAN RESMI SPMB · TA 2026/2027</p>
            </div>
          </div>
          <span class="mono receipt-stamp">TERVERIFIKASI LUNAS</span>
        </div>

        <!-- Header Checkout -->
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span class="mono text-lg font-extrabold text-[var(--brand-primary)]">{{ inv.kodeInvoice }}</span>
            <p class="text-sm text-muted mt-0.5">
              No. Pendaftaran: <strong class="mono">{{ inv.pendaftaran?.noPendaftaran }}</strong>
              · {{ inv.pendaftaran?.pendaftar?.namaLengkap }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <StatusBadge
              v-if="inv.pendaftaran"
              :status="inv.pendaftaran.statusPendaftaran"
              kind="pendaftaran"
            />
            <StatusBadge :status="inv.statusBayar" kind="bayar" />
          </div>
        </div>

        <!-- Ringkasan Jurusan, Berkas & Perhitungan Biaya -->
        <div class="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div class="lg:col-span-6 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
            <h2 class="text-sm font-bold uppercase tracking-wide text-muted mb-2">
              Ringkasan Pilihan Jurusan
            </h2>
            <ul class="flex flex-col gap-1.5 text-sm" role="list">
              <template v-if="inv.pendaftaran?.detailPendaftarans?.length">
                <li
                  v-for="det in inv.pendaftaran.detailPendaftarans"
                  :key="det.id"
                  class="flex items-center justify-between gap-2"
                >
                  <span>
                    <strong>Pilihan {{ det.pilihanKe }}:</strong>
                    {{ det.prodi?.namaProdi }} ({{ det.prodi?.kodeProdi }})
                  </span>
                  <span class="mono text-xs font-bold tabular whitespace-nowrap shrink-0">Rp 50.000</span>
                </li>
              </template>
              <li v-else class="flex items-center justify-between gap-2">
                <span>
                  <strong>Pilihan 1:</strong>
                  {{ inv.pendaftaran?.prodi?.namaProdi }} ({{ inv.pendaftaran?.prodi?.kodeProdi }})
                </span>
                <span class="mono text-xs font-bold tabular whitespace-nowrap shrink-0">Rp 50.000</span>
              </li>
            </ul>

            <div class="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-3">
              <span class="text-sm font-bold">
                Total Biaya ({{ inv.pendaftaran?.detailPendaftarans?.length || 1 }} jurusan × Rp 50.000)
              </span>
              <strong class="text-xl tabular text-[var(--brand-primary)]">
                {{ formatRupiah(inv.jumlahBayar) }}
              </strong>
            </div>
          </div>

          <div class="lg:col-span-6 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
            <div class="flex items-center justify-between gap-2 mb-2">
              <h2 class="text-sm font-bold uppercase tracking-wide text-muted">
                Ringkasan Status Berkas
              </h2>
              <span class="text-xs font-semibold text-muted">
                {{ inv.pendaftaran?.berkas?.length ?? 0 }} dokumen diunggah
              </span>
            </div>
            <ul v-if="inv.pendaftaran?.berkas?.length" class="flex flex-col gap-1.5 text-xs" role="list">
              <li
                v-for="doc in inv.pendaftaran.berkas"
                :key="doc.id"
                class="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-[var(--border-color)]"
              >
                <span class="font-semibold">{{ doc.persyaratan?.nama || formatJenisBerkas(doc.jenisBerkas) }}</span>
                <StatusBadge :status="doc.statusValidasi" kind="berkas" />
              </li>
            </ul>
            <p v-else class="text-xs text-muted">
              Belum ada berkas yang diunggah.
            </p>
          </div>
        </div>

        <!-- Status Lunas (Dikonfirmasi Admin) -->
        <div
          v-if="inv.statusBayar === 'LUNAS'"
          class="receipt-success-panel mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div class="flex items-start gap-2.5 text-sm text-emerald-900">
            <CheckCircle2 :size="20" class="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <strong>Pembayaran Lunas (Dikonfirmasi Admin) · {{ formatMetodeBayar(inv.metodePembayaran) }}</strong>
              <p class="text-xs text-emerald-800 mt-0.5">
                Terkonfirmasi pada {{ formatTanggal(inv.waktuBayar, true) }}. Kartu Tanda Peserta seleksi Anda sudah terbuka.
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-2 no-print">
            <router-link to="/pendaftar/hasil" class="btn btn-primary btn-sm">
              <Award :size="15" aria-hidden="true" />
              Lihat Kartu Peserta
            </router-link>
            <button type="button" class="btn btn-secondary btn-sm" @click="printReceipt(inv.id)">
              <Printer :size="15" aria-hidden="true" />
              Cetak Kuitansi
            </button>
          </div>
        </div>

        <!-- Sudah Diajukan Pendaftar -> Menunggu Konfirmasi Admin -->
        <div
          v-else-if="inv.statusBayar === 'MENUNGGU_KONFIRMASI'"
          class="mt-5 no-print rounded-xl border border-blue-200 bg-blue-50/80 p-4"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="flex items-start gap-2.5 text-sm text-blue-950">
              <Clock :size="20" class="mt-0.5 shrink-0 text-blue-700" aria-hidden="true" />
              <div>
                <strong>Pengajuan Pembayaran Terkirim — Menunggu Konfirmasi Admin</strong>
                <p class="mt-1 text-xs text-blue-900">
                  Kode Pembayaran <span class="mono font-bold">{{ inv.kodeInvoice }}</span>
                  (VA <span class="mono font-bold">88908-2026-{{ String(inv.id).padStart(4, '0') }}</span>)
                  sebesar <strong>{{ formatRupiah(inv.jumlahBayar) }}</strong> melalui
                  <strong>{{ formatMetodeBayar(inv.metodePembayaran) }}</strong> telah diajukan pada
                  {{ formatTanggal(inv.waktuBayar, true) }}.
                </p>
                <p class="mt-1 text-xs text-blue-800">
                  Admin panitia akan memeriksa dan mengonfirmasi pembayaran Anda menjadi <strong>Lunas</strong>.
                </p>
              </div>
            </div>
            <a
              v-if="inv.buktiBayarPath"
              :href="inv.buktiBayarPath"
              target="_blank"
              rel="noopener"
              class="btn btn-secondary btn-sm"
            >
              Lihat Bukti Terunggah
            </a>
          </div>
        </div>

        <!-- Pengajuan Ditolak Admin -->
        <div
          v-else-if="inv.statusBayar === 'DITOLAK'"
          class="mt-5 no-print rounded-xl border border-red-200 bg-red-50/80 p-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle :size="20" class="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <strong>Pengajuan Pembayaran Ditolak oleh Admin</strong>
                <p class="text-xs mt-0.5">
                  Silakan periksa kembali nominal atau bukti pembayaran Anda, lalu klik tombol di samping untuk mengajukan pembayaran ulang.
                </p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="processingId === inv.id"
              @click="handleResetTimer(inv)"
            >
              <RefreshCw :size="16" aria-hidden="true" />
              Ajukan Ulang Pembayaran
            </button>
          </div>
        </div>

        <!-- Status Gagal (Timer 10 Menit Habis) -->
        <div
          v-else-if="inv.statusBayar === 'GAGAL'"
          class="mt-5 no-print rounded-xl border border-red-200 bg-red-50/80 p-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle :size="20" class="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <strong>Status Pembayaran: Gagal (Waktu 10 Menit Habis)</strong>
                <p class="text-xs mt-0.5">
                  Batas waktu sesi pengajuan pembayaran 10 menit telah berakhir. Mulai ulang sesi untuk mengajukan pembayaran ke Admin.
                </p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="processingId === inv.id"
              @click="handleResetTimer(inv)"
            >
              <RefreshCw :size="16" aria-hidden="true" />
              Ulangi Sesi Pembayaran (10 Menit)
            </button>
          </div>
        </div>

        <!-- Kode Pembayaran Terbit (TERVERIFIKASI + BELUM_BAYAR) -> Siap Diajukan ke Admin -->
        <div v-else class="mt-5 no-print flex flex-col gap-4">
          <div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-start gap-2.5 text-sm text-emerald-950">
              <CheckCircle2 :size="20" class="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <strong>Data Terverifikasi Admin — Kode Pembayaran Anda Telah Terbit</strong>
                <p class="text-xs text-emerald-900 mt-0.5">
                  Gunakan Kode Invoice <span class="mono font-bold">{{ inv.kodeInvoice }}</span> atau Virtual Account
                  <span class="mono font-bold">88908-2026-{{ String(inv.id).padStart(4, '0') }}</span>, lalu ajukan pembayaran agar segera dikonfirmasi oleh Admin.
                </p>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-[var(--brand-primary)]/35 bg-[var(--brand-primary-soft)]/50 p-4 flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-start gap-3">
              <Clock :size="22" class="mt-0.5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                  Batas Waktu Sesi Pembayaran (10 Menit)
                </span>
                <p class="text-xs text-muted mt-0.5">
                  Ajukan pembayaran sebelum timer mencapai 00:00 agar sesi tetap aktif.
                </p>
              </div>
            </div>
            <div
              class="mono rounded-xl px-4 py-2 text-2xl font-extrabold tabular shadow-sm border"
              :class="
                getRemainingSeconds(inv) <= 120
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-white text-[var(--brand-primary)] border-[var(--brand-primary)]/30'
              "
              role="timer"
              aria-live="off"
            >
              {{ formatCountdown(getRemainingSeconds(inv)) }}
            </div>
          </div>

          <div class="callout callout-info text-sm">
            <CreditCard :size="18" aria-hidden="true" />
            <div>
              <strong>Instruksi Pembayaran:</strong>
              Pilih kanal pembayaran di bawah, catat Nomor Virtual Account
              <span class="mono font-bold">88908-2026-{{ String(inv.id).padStart(4, '0') }}</span>
              (Kode Invoice <span class="mono font-bold">{{ inv.kodeInvoice }}</span>) dengan nominal tepat
              <strong class="tabular">{{ formatRupiah(inv.jumlahBayar) }}</strong>, lalu klik
              <strong>Ajukan Pembayaran ke Admin</strong> untuk menunggu verifikasi pelunasan dari panitia.
            </div>
          </div>

          <fieldset class="form-section">
            <legend>Pilih Kanal &amp; Ajukan Pembayaran</legend>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 mt-2">
              <label
                v-for="m in metodeList"
                :key="m.kode"
                class="radio-pill"
              >
                <input
                  v-model="selectedMetode[inv.id]"
                  type="radio"
                  :name="`metode-${inv.id}`"
                  :value="m.kode"
                />
                <span>{{ m.label }}</span>
              </label>
            </div>

            <div class="field mt-4">
              <label :for="`bukti-${inv.id}`" class="flex items-center gap-1.5 text-sm font-semibold">
                <Upload :size="15" aria-hidden="true" />
                Unggah Bukti Pembayaran / Transfer (Opsional · JPG/PNG/PDF maks 5 MB)
              </label>
              <input
                :id="`bukti-${inv.id}`"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                class="field-control mt-1"
                @change="handleProofFileChange(inv.id, $event)"
              />
              <p v-if="selectedProofFile[inv.id]" class="text-xs text-emerald-700 mt-1">
                File dipilih: <strong>{{ selectedProofFile[inv.id]?.name }}</strong>
              </p>
            </div>

            <div class="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]">
              <span class="text-xs text-muted">
                Status: <strong>Kode Terbit (Belum Diajukan)</strong> · Nominal {{ formatRupiah(inv.jumlahBayar) }}
              </span>
              <button
                type="button"
                class="btn btn-primary"
                :disabled="processingId === inv.id"
                @click="handleSubmitPayment(inv)"
              >
                <Send :size="16" aria-hidden="true" />
                <span>
                  {{
                    processingId === inv.id
                      ? 'Mengirim Pengajuan...'
                      : `Ajukan Pembayaran ke Admin (${formatRupiah(inv.jumlahBayar)})`
                  }}
                </span>
              </button>
            </div>
          </fieldset>
        </div>
      </article>
    </div>
  </AppLayout>
</template>

<style scoped>
.receipt-kop {
  display: none;
}

@media print {
  .receipt-kop {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding-block-end: 0.9rem;
    margin-block-end: 1rem;
    border-block-end: 2px solid var(--brand-primary);
  }

  .receipt-school {
    display: block;
    font-size: 1.05rem;
    letter-spacing: 0.03em;
  }

  .receipt-stamp {
    font-size: 0.72rem;
    font-weight: 800;
    padding: 0.3rem 0.65rem;
    border: 2px solid var(--status-success-fg);
    border-radius: 0.4rem;
    color: var(--status-success-fg);
  }
}
</style>
