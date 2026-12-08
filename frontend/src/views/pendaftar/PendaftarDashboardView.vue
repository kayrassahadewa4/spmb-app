<script setup lang="ts">
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  CircleDot,
  Clock,
  CreditCard,
  FileText,
  Route,
  Sparkles,
  UserCheck,
} from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import StatCard from '../../components/StatCard.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, dashboardApi } from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type { PendaftarDashboardSummary } from '../../types/spmb';
import {
  formatStatusBayar,
  formatStatusDaftarUlang,
  formatTanggal,
} from '../../utils/formatters';

const toastStore = useToastStore();
const summary = ref<PendaftarDashboardSummary | null>(null);
const loading = ref(true);

const latestReg = computed(() => summary.value?.pendaftarans[0] ?? null);
const latestPayment = computed(() =>
  latestReg.value?.statusPendaftaran === 'TERVERIFIKASI'
    ? (latestReg.value?.pembayaran?.[0] ?? null)
    : null,
);
const rekomendasiPersonal = computed(
  () => summary.value?.rekomendasiPersonal ?? null,
);
const paymentSummary = computed(() => {
  const pay = latestPayment.value;
  if (!pay) {
    return {
      value: 'Belum Terbit',
      hint:
        latestReg.value && latestReg.value.statusPendaftaran !== 'TERVERIFIKASI'
          ? 'Muncul setelah diverifikasi Admin'
          : 'Menunggu verifikasi Admin',
      tone: 'warn' as const,
    };
  }
  const shortMap: Record<string, string> = {
    BELUM_BAYAR: 'Kode Terbit',
    MENUNGGU_KONFIRMASI: 'Menunggu Admin',
    LUNAS: 'Lunas',
    DITOLAK: 'Ditolak',
    GAGAL: 'Gagal',
  };
  const toneMap: Record<string, 'success' | 'warn' | 'accent'> = {
    LUNAS: 'success',
    DITOLAK: 'accent',
    GAGAL: 'accent',
    BELUM_BAYAR: 'warn',
    MENUNGGU_KONFIRMASI: 'warn',
  };
  return {
    value: shortMap[pay.statusBayar] ?? formatStatusBayar(pay.statusBayar),
    hint: `${pay.kodeInvoice} · ${formatStatusBayar(pay.statusBayar)}`,
    tone: toneMap[pay.statusBayar] ?? ('warn' as const),
  };
});
const completedSteps = computed(
  () => summary.value?.steps.filter((s) => s.selesai).length ?? 0,
);

onMounted(async () => {
  try {
    summary.value = await dashboardApi.getPendaftar();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat ringkasan akun Anda.',
      'error',
    );
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Beranda Pendaftar</h1>
        <p class="text-muted">
          Pantau kelengkapan biodata, validasi berkas, pembayaran, dan pengumuman hasil seleksi Anda.
        </p>
      </div>
      <router-link
        v-if="summary && !summary.hasBiodata"
        to="/pendaftar/biodata"
        class="btn btn-primary"
      >
        Lengkapi Biodata Sekarang
        <ArrowRight :size="17" aria-hidden="true" />
      </router-link>
      <router-link
        v-else-if="summary && summary.pendaftarans.length === 0"
        to="/pendaftar/daftar"
        class="btn btn-primary"
      >
        Pilih Jalur &amp; Jurusan SMK
        <ArrowRight :size="17" aria-hidden="true" />
      </router-link>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat ringkasan akun Anda...</p>

    <template v-else-if="summary">
      <div
        v-if="latestReg?.statusPendaftaran === 'PERLU_REVISI'"
        class="callout callout-warn mt-4"
        role="alert"
      >
        <AlertTriangle :size="20" aria-hidden="true" />
        <div>
          <strong>Perlu Revisi Berkas / Data Pendaftaran</strong>
          <p class="mt-1">
            {{ latestReg.catatanVerifikator || 'Mohon periksa berkas yang ditolak dan unggah perbaikan.' }}
          </p>
          <router-link to="/pendaftar/berkas" class="btn btn-secondary btn-sm mt-2">
            Perbaiki Berkas
          </router-link>
        </div>
      </div>

      <div
        v-else-if="
          latestReg?.statusPendaftaran === 'TERVERIFIKASI' &&
          latestPayment?.statusBayar === 'BELUM_BAYAR'
        "
        class="callout callout-success mt-4"
        role="status"
      >
        <CreditCard :size="22" aria-hidden="true" />
        <div>
          <strong>Data Anda Terverifikasi! Kode Pembayaran Sudah Terbit</strong>
          <p class="mt-1">
            Kode Invoice: <span class="mono font-bold">{{ latestPayment.kodeInvoice }}</span>
            · Virtual Account:
            <span class="mono font-bold">88908-2026-{{ String(latestPayment.id).padStart(4, '0') }}</span>.
            Silakan ajukan pembayaran pada menu Pembayaran agar segera dikonfirmasi oleh Admin.
          </p>
          <div class="flex flex-wrap gap-2 mt-2">
            <router-link to="/pendaftar/pembayaran" class="btn btn-primary btn-sm">
              Ajukan Pembayaran Sekarang
            </router-link>
          </div>
        </div>
      </div>

      <div
        v-else-if="latestPayment?.statusBayar === 'MENUNGGU_KONFIRMASI'"
        class="callout callout-info mt-4"
        role="status"
      >
        <Clock :size="20" aria-hidden="true" />
        <div>
          <strong>Pengajuan Pembayaran Menunggu Konfirmasi Admin</strong>
          <p class="mt-1">
            Kode <span class="mono font-bold">{{ latestPayment.kodeInvoice }}</span> telah Anda ajukan dan sedang diperiksa oleh panitia untuk disahkan Lunas.
          </p>
        </div>
      </div>

      <div
        v-else-if="latestReg?.statusKelulusan === 'LULUS'"
        class="callout callout-success mt-4"
      >
        <Award :size="22" aria-hidden="true" />
        <div>
          <strong>Selamat! Anda Dinyatakan LULUS Seleksi SPMB SMK Tunas Media</strong>
          <p class="mt-1">
            Nomor Pendaftaran <span class="mono">{{ latestReg.noPendaftaran }}</span> diterima di
            jurusan <strong>{{ latestReg.prodi?.namaProdi }} ({{ latestReg.prodi?.kodeProdi }})</strong>.
            Status daftar ulang saat ini:
            <strong>{{ formatStatusDaftarUlang(latestReg.statusDaftarUlang) }}</strong>.
          </p>
          <div class="flex flex-wrap gap-2 mt-2">
            <router-link to="/pendaftar/hasil" class="btn btn-primary btn-sm">
              Buka SKL &amp; Konfirmasi Daftar Ulang
            </router-link>
          </div>
        </div>
      </div>

      <section class="stats-grid mt-6" aria-label="Ringkasan Status">
        <StatCard
          label="Progres Tahapan"
          :value="`${completedSteps} / ${summary.steps.length}`"
          hint="Langkah penyelesaian SPMB"
          :icon="UserCheck"
          tone="primary"
        />
        <StatCard
          label="Nomor Pendaftaran"
          :value="latestReg?.noPendaftaran || 'Belum Ada'"
          :hint="latestReg?.jalur?.namaJalur || 'Belum memilih jalur'"
          :icon="Route"
          tone="accent"
        />
        <StatCard
          label="Status Berkas"
          :value="`${latestReg?.berkas?.filter((b) => b.statusValidasi === 'VALID').length ?? 0} Valid`"
          :hint="`Total ${latestReg?.berkas?.length ?? 0} dokumen diunggah`"
          :icon="FileText"
          tone="success"
        />
        <StatCard
          label="Status Pembayaran"
          :value="paymentSummary.value"
          :hint="paymentSummary.hint"
          :icon="CreditCard"
          :tone="paymentSummary.tone"
        />
      </section>

      <div class="dashboard-columns mt-6">
        <section class="card" aria-label="Tahapan Pendaftaran">
          <div class="flex items-center justify-between gap-2">
            <h2>Alur Progres Pendaftaran Anda</h2>
            <span class="progress-badge tabular">
              {{ completedSteps }} / {{ summary.steps.length }} Selesai
            </span>
          </div>
          <div class="progress-track mt-3" aria-hidden="true">
            <div
              class="progress-fill"
              :style="{ width: `${Math.round((completedSteps / summary.steps.length) * 100)}%` }"
            ></div>
          </div>
          <ol class="timeline mt-4">
            <li
              v-for="item in summary.steps"
              :key="item.step"
              class="timeline-item"
              :class="{ 'is-done': item.selesai }"
            >
              <span class="timeline-marker" aria-hidden="true">
                <CheckCircle2 v-if="item.selesai" :size="18" />
                <CircleDot v-else :size="18" />
              </span>
              <div>
                <p class="timeline-title">{{ item.step }}. {{ item.judul }}</p>
                <p class="text-sm text-muted">{{ item.keterangan }}</p>
              </div>
            </li>
          </ol>
        </section>

        <section class="card" aria-label="Daftar Pengajuan Saya">
          <div class="flex items-center justify-between gap-2">
            <h2>Riwayat Pengajuan</h2>
            <router-link
              v-if="
                summary.pendaftarans.length === 0 ||
                latestReg?.statusPendaftaran === 'DRAFT' ||
                latestReg?.statusPendaftaran === 'PERLU_REVISI'
              "
              to="/pendaftar/daftar"
              class="btn btn-secondary btn-sm"
            >
              {{ summary.pendaftarans.length === 0 ? 'Ajukan Pendaftaran' : 'Kelola & Kirim' }}
            </router-link>
          </div>

          <p v-if="summary.pendaftarans.length === 0" class="text-muted mt-4">
            Anda belum mengajukan pendaftaran pada jalur mana pun.
          </p>

          <div v-else class="reg-list mt-4">
            <article v-for="reg in summary.pendaftarans" :key="reg.id" class="reg-item card-muted">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="mono font-bold">{{ reg.noPendaftaran }}</span>
                <div class="flex flex-wrap gap-2">
                  <StatusBadge :status="reg.statusPendaftaran" kind="pendaftaran" />
                  <StatusBadge :status="reg.statusKelulusan" kind="kelulusan" />
                </div>
              </div>
              <p class="mt-2 font-semibold">
                <template v-if="reg.detailPendaftarans?.length">
                  {{
                    reg.detailPendaftarans
                      .map((d) => `${d.pilihanKe}. ${d.prodi?.namaProdi} (${d.prodi?.kodeProdi})`)
                      .join(' · ')
                  }}
                </template>
                <template v-else>
                  {{ reg.prodi?.namaProdi }} ({{ reg.prodi?.kodeProdi }})
                </template>
              </p>
              <p class="text-sm text-muted">
                {{ reg.jalur?.namaJalur }} · Daftar: {{ formatTanggal(reg.tanggalDaftar) }}
              </p>
              <div class="flex flex-wrap gap-2 mt-3">
                <router-link to="/pendaftar/berkas" class="btn btn-secondary btn-sm">
                  Berkas ({{ reg.berkas?.length ?? 0 }})
                </router-link>
                <router-link to="/pendaftar/pembayaran" class="btn btn-secondary btn-sm">
                  Pembayaran
                </router-link>
                <router-link to="/pendaftar/hasil" class="btn btn-primary btn-sm">
                  Kartu &amp; Hasil
                </router-link>
              </div>
            </article>
          </div>
        </section>
      </div>

      <!-- Rekomendasi Jurusan Personal & Statistik Minat Pendaftar -->
      <section
        v-if="rekomendasiPersonal"
        class="mt-6 flex flex-col gap-5"
        aria-label="Rekomendasi Jurusan Personal dan Statistik Minat Pendaftar"
      >
        <div class="card border-t-4 border-[var(--brand-primary)]">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                <Sparkles :size="14" aria-hidden="true" />
                Rekomendasi Jurusan Khusus untuk Anda
              </span>
              <h2 class="mt-1">Rekomendasi Jurusan Personal &amp; Statistik Minat</h2>
              <p class="text-sm text-muted mt-1">
                {{ rekomendasiPersonal.ringkasanProfilMinat }}
              </p>
            </div>
            <router-link to="/pendaftar/daftar" class="btn btn-secondary btn-sm">
              Kelola Pilihan Jurusan
              <ArrowRight :size="15" aria-hidden="true" />
            </router-link>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <article
              v-for="(rec, idx) in rekomendasiPersonal.rekomendasiUtama"
              :key="rec.id"
              class="card-muted flex flex-col justify-between gap-3 border border-[var(--border-color)]"
            >
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="mono rounded-full bg-[var(--brand-primary)] px-2.5 py-0.5 text-xs font-bold text-white">
                      Rekomendasi #{{ idx + 1 }}
                    </span>
                    <span class="mono rounded bg-white px-2 py-0.5 text-xs font-bold border border-[var(--border-color)]">
                      {{ rec.kodeProdi }}
                    </span>
                  </div>
                  <span class="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700 tabular">
                    Minat Personal {{ rec.skorKecocokanPersonal }}%
                  </span>
                </div>

                <h3 class="mt-2 font-bold text-base">{{ rec.namaProdi }}</h3>
                <p class="text-xs text-muted">{{ rec.fakultas }}</p>
                <p class="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {{ rec.alasanRekomendasi }}
                </p>

                <div class="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span class="rounded bg-white px-2 py-1 border border-[var(--border-color)] tabular">
                    Peminat: <strong>{{ rec.totalPeminat }}</strong> ({{ rec.persenMinatPendaftar }}%)
                  </span>
                  <span class="rounded bg-white px-2 py-1 border border-[var(--border-color)] tabular">
                    Sisa Kuota: <strong>{{ rec.sisaKuota }}/{{ rec.kuota }}</strong>
                  </span>
                  <span class="rounded bg-white px-2 py-1 border border-[var(--border-color)]">
                    Persaingan: <strong>{{ rec.tingkatPersaingan }}</strong>
                  </span>
                  <span
                    v-if="rec.sudahDipilih"
                    class="rounded bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 font-semibold"
                  >
                    Sudah Anda Pilih
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between border-t border-[var(--border-color)] pt-2.5">
                <div class="flex flex-wrap gap-1">
                  <span
                    v-for="kw in rec.kataKunciUtama.slice(0, 3)"
                    :key="kw"
                    class="text-[11px] text-muted"
                  >
                    #{{ kw }}
                  </span>
                </div>
                <router-link :to="`/jurusan/${rec.id}`" class="btn btn-primary btn-sm">
                  Detail Jurusan
                  <ArrowRight :size="14" aria-hidden="true" />
                </router-link>
              </div>
            </article>
          </div>
        </div>

        <!-- Statistik Minat Pendaftar -->
        <div class="card">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="flex items-center gap-2">
                <BarChart3 :size="20" aria-hidden="true" />
                Statistik Minat Pendaftar (Personal vs. Sebaran Pendaftar)
              </h2>
              <p class="text-sm text-muted mt-0.5">
                Perbandingan skor minat personal Anda dengan data peminat aktif seluruh pendaftar di SMK Tunas Media.
              </p>
            </div>
            <div class="flex flex-wrap gap-2 text-xs">
              <span class="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-3 py-1 font-semibold tabular">
                Total Pilihan: {{ rekomendasiPersonal.statistikMinatPendaftar.totalPilihanTercatat }}
              </span>
              <span
                v-if="rekomendasiPersonal.statistikMinatPendaftar.jurusanTerpopuler"
                class="rounded-full bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] px-3 py-1 font-bold"
              >
                Terpopuler: {{ rekomendasiPersonal.statistikMinatPendaftar.jurusanTerpopuler.kodeProdi }}
                ({{ rekomendasiPersonal.statistikMinatPendaftar.jurusanTerpopuler.totalPeminat }})
              </span>
              <span
                v-if="rekomendasiPersonal.statistikMinatPendaftar.peluangTerbesar"
                class="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 font-bold"
              >
                Peluang Terbesar: {{ rekomendasiPersonal.statistikMinatPendaftar.peluangTerbesar.kodeProdi }}
              </span>
            </div>
          </div>

          <div class="mt-4 flex flex-col gap-3.5">
            <div
              v-for="stat in rekomendasiPersonal.statistikMinatPendaftar.sebaranJurusan"
              :key="stat.id"
              class="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3.5"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="mono rounded bg-white px-2 py-0.5 text-xs font-bold border border-[var(--border-color)]">
                    {{ stat.kodeProdi }}
                  </span>
                  <strong class="text-sm">{{ stat.namaProdi }}</strong>
                  <span
                    v-if="stat.sudahDipilih"
                    class="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold"
                  >
                    Pilihan Anda
                  </span>
                </div>
                <span class="text-xs text-muted tabular">
                  Pilihan 1: <strong>{{ stat.peminatPilihan1 }}</strong> ·
                  Pilihan 2: <strong>{{ stat.peminatPilihan2 }}</strong> ·
                  Sisa Kuota: <strong>{{ stat.sisaKuota }}/{{ stat.kuota }}</strong>
                </span>
              </div>

              <div class="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <div class="flex justify-between text-xs mb-1">
                    <span class="font-semibold text-[var(--brand-primary)]">Kecocokan Minat Anda</span>
                    <strong class="tabular text-[var(--brand-primary)]">{{ stat.skorMinatPersonal }}%</strong>
                  </div>
                  <div class="interest-track">
                    <div
                      class="interest-fill is-personal"
                      :style="{ width: `${stat.skorMinatPersonal}%` }"
                    ></div>
                  </div>
                </div>

                <div>
                  <div class="flex justify-between text-xs mb-1">
                    <span class="font-semibold text-muted">Statistik Minat Semua Pendaftar</span>
                    <strong class="tabular">{{ stat.totalPeminat }} peminat ({{ stat.persenMinatPendaftar }}%)</strong>
                  </div>
                  <div class="interest-track">
                    <div
                      class="interest-fill is-global"
                      :style="{ width: `${Math.max(stat.persenMinatPendaftar, stat.totalPeminat > 0 ? 8 : 0)}%` }"
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </AppLayout>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.dashboard-columns {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 1.25rem;
  align-items: start;
}

.timeline {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.timeline-item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.65rem 0.8rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-canvas);
}

.timeline-item.is-done {
  border-color: color-mix(in oklab, var(--status-success-fg) 35%, transparent);
  background-color: var(--status-success-bg);
}

.timeline-marker {
  color: var(--text-muted);
  margin-block-start: 0.1rem;
}

.timeline-item.is-done .timeline-marker {
  color: var(--status-success-fg);
}

.timeline-title {
  font-weight: 700;
  font-size: 0.94rem;
}

.reg-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.font-bold {
  font-weight: 700;
}

.font-semibold {
  font-weight: 600;
}

.progress-badge {
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.progress-track {
  block-size: 8px;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.progress-fill {
  block-size: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg var(--in-oklch), var(--brand-primary), var(--brand-accent));
  transition: width 0.3s ease;
}

.interest-track {
  block-size: 8px;
  border-radius: 999px;
  background-color: white;
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.interest-fill {
  block-size: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.interest-fill.is-personal {
  background-color: var(--brand-primary);
}

.interest-fill.is-global {
  background-color: var(--brand-accent);
}

@media (max-width: 900px) {
  .dashboard-columns {
    grid-template-columns: 1fr;
  }
}
</style>
