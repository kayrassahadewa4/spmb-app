<script setup lang="ts">
import {
  ArrowRight,
  Award,
  CreditCard,
  FileCheck2,
  Users,
  Wallet,
} from 'lucide-vue-next';
import { onMounted, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import AdminPipelineStatsRow from '../../components/AdminPipelineStatsRow.vue';
import AdminStatusDonutCard from '../../components/AdminStatusDonutCard.vue';
import AdminTrendChart from '../../components/AdminTrendChart.vue';
import StatCard from '../../components/StatCard.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { dashboardApi, ApiError } from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type { AdminDashboardSummary } from '../../types/spmb';
import { formatRupiah, formatTanggal } from '../../utils/formatters';

const toastStore = useToastStore();
const summary = ref<AdminDashboardSummary | null>(null);
const loading = ref(true);

onMounted(async () => {
  try {
    summary.value = await dashboardApi.getAdmin();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat ringkasan statistik panitia.',
      'error',
    );
  } finally {
    loading.value = false;
  }
});

function kuotaPercent(terisi: number, kuota: number): number {
  if (kuota <= 0) return 0;
  return Math.min(100, Math.round((terisi / kuota) * 100));
}
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Ringkasan Panitia SPMB SMK Tunas Media</h1>
        <p class="text-muted">
          Pantau antrian verifikasi, penerimaan biaya pendaftaran, serta keterisian kuota jurusan
          keahlian secara langsung.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <router-link to="/admin/pendaftaran" class="btn btn-primary btn-sm">
          Buka Antrian Verifikasi
        </router-link>
        <router-link to="/admin/nilai" class="btn btn-secondary btn-sm">
          Input Nilai &amp; Kelulusan
        </router-link>
      </div>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat statistik panitia...</p>

    <template v-else-if="summary">
      <section class="stats-grid mt-6" aria-label="Indikator Utama SPMB">
        <StatCard
          label="Total Pendaftaran"
          :value="summary.kpi.totalPendaftaran"
          :hint="`${summary.kpi.totalAkunPendaftar} profil pendaftar terisi`"
          :icon="Users"
          tone="primary"
        />
        <StatCard
          label="Perlu Verifikasi Berkas"
          :value="summary.kpi.menungguVerifikasi"
          :hint="`${summary.kpi.perluRevisi} status perlu revisi`"
          :icon="FileCheck2"
          tone="warn"
        />
        <StatCard
          label="Konfirmasi Pembayaran"
          :value="summary.kpi.pembayaranPending"
          hint="Menunggu cek bukti bayar"
          :icon="CreditCard"
          tone="accent"
        />
        <StatCard
          label="Lulus / Total Kuota"
          :value="`${summary.kpi.lulusTotal} / ${summary.kpi.totalKuota}`"
          :hint="`${summary.kpi.terverifikasi} peserta terverifikasi`"
          :icon="Award"
          tone="success"
        />
        <StatCard
          label="Pemasukan Lunas"
          :value="formatRupiah(summary.kpi.totalPemasukanLunas)"
          hint="Akumulasi invoice berstatus lunas"
          :icon="Wallet"
          tone="primary"
        />
      </section>

      <section class="analytics-showcase mt-6">
        <div class="analytics-primary-grid">
          <AdminTrendChart :tren-harian="summary.statistik.trenHarian" />
          <AdminStatusDonutCard
            :status-pendaftaran="summary.statistik.statusPendaftaran"
            :total-pendaftaran="summary.kpi.totalPendaftaran"
          />
        </div>

        <AdminPipelineStatsRow
          :sebaran-jalur="summary.sebaranJalur"
          :statistik="summary.statistik"
          :total-pendaftaran="summary.kpi.totalPendaftaran"
        />
      </section>

      <div class="queue-grid mt-6">
        <section class="card" aria-label="Antrian Verifikasi Pendaftaran">
          <div class="flex items-center justify-between gap-2">
            <h2>Antrian Verifikasi Berkas</h2>
            <router-link to="/admin/pendaftaran" class="text-sm font-semibold">
              Lihat Semua
            </router-link>
          </div>
          <p v-if="summary.antrianVerifikasi.length === 0" class="text-muted mt-3">
            Tidak ada antrian verifikasi pendaftaran saat ini.
          </p>
          <ul v-else class="queue-list mt-3" role="list">
            <li v-for="reg in summary.antrianVerifikasi" :key="reg.id" class="queue-item">
              <div>
                <p class="font-bold">
                  {{ reg.pendaftar?.namaLengkap }}
                  <span class="mono text-xs text-muted">({{ reg.noPendaftaran }})</span>
                </p>
                <p class="text-xs text-muted">
                  {{ reg.prodi?.namaProdi }} · {{ reg.jalur?.namaJalur }}
                </p>
              </div>
              <div class="flex items-center gap-2">
                <StatusBadge :status="reg.statusPendaftaran" kind="pendaftaran" />
                <router-link :to="`/admin/pendaftaran/${reg.id}`" class="btn btn-secondary btn-sm">
                  Periksa
                  <ArrowRight :size="14" aria-hidden="true" />
                </router-link>
              </div>
            </li>
          </ul>
        </section>

        <section class="card" aria-label="Antrian Konfirmasi Pembayaran">
          <div class="flex items-center justify-between gap-2">
            <h2>Konfirmasi Pembayaran Tertunda</h2>
            <router-link to="/admin/pembayaran" class="text-sm font-semibold">
              Lihat Semua
            </router-link>
          </div>
          <p v-if="summary.antrianPembayaran.length === 0" class="text-muted mt-3">
            Tidak ada bukti pembayaran yang menunggu konfirmasi.
          </p>
          <ul v-else class="queue-list mt-3" role="list">
            <li v-for="pay in summary.antrianPembayaran" :key="pay.id" class="queue-item">
              <div>
                <p class="font-bold">
                  {{ pay.pendaftaran?.pendaftar?.namaLengkap }}
                  <span class="mono text-xs text-muted">({{ pay.kodeInvoice }})</span>
                </p>
                <p class="text-xs text-muted">
                  {{ formatRupiah(pay.jumlahBayar) }} · {{ formatTanggal(pay.waktuBayar, true) }}
                </p>
              </div>
              <router-link to="/admin/pembayaran" class="btn btn-secondary btn-sm">
                Verifikasi
                <ArrowRight :size="14" aria-hidden="true" />
              </router-link>
            </li>
          </ul>
        </section>
      </div>

      <section class="card mt-6" aria-label="Sebaran Kuota Jurusan">
        <h2>Sebaran Peminat &amp; Keterisian Kuota per Jurusan SMK</h2>
        <div class="table-wrapper mt-4">
          <table class="data-table">
            <caption>Rekapitulasi Peminat dan Kelulusan per Jurusan SMK Tunas Media</caption>
            <thead>
              <tr>
                <th scope="col">Konsentrasi Keahlian</th>
                <th scope="col">Program</th>
                <th scope="col">Bidang Keahlian</th>
                <th scope="col">Total Peminat</th>
                <th scope="col">Lulus / Kuota</th>
                <th scope="col">Progres Kuota</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="prodi in summary.sebaranProdi" :key="prodi.id">
                <th scope="row">
                  {{ prodi.namaProdi }}
                  <span class="mono text-xs text-muted">({{ prodi.kodeProdi }})</span>
                </th>
                <td data-label="Program">{{ prodi.jenjang }}</td>
                <td data-label="Bidang Keahlian">{{ prodi.fakultas }}</td>
                <td data-label="Total Peminat" class="tabular">{{ prodi.totalPeminat }} pendaftar</td>
                <td data-label="Lulus / Kuota" class="tabular">
                  <strong>{{ prodi.terisiLulus }}</strong> / {{ prodi.kuota }}
                </td>
                <td data-label="Progres Kuota" style="min-inline-size: 160px;">
                  <div class="meter-wrap">
                    <div class="meter-track" aria-hidden="true">
                      <div
                        class="meter-fill"
                        :style="{ width: `${kuotaPercent(prodi.terisiLulus, prodi.kuota)}%` }"
                      ></div>
                    </div>
                    <span class="text-xs tabular">
                      {{ kuotaPercent(prodi.terisiLulus, prodi.kuota) }}%
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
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
  grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
  gap: 1rem;
}

.analytics-primary-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 1.25rem;
}

@media (max-width: 1080px) {
  .analytics-primary-grid {
    grid-template-columns: 1fr;
  }
}

.queue-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 1.25rem;
}

.queue-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.queue-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0.9rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-canvas);
}

.meter-wrap {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.meter-track {
  flex: 1;
  block-size: 8px;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.meter-fill {
  block-size: 100%;
  background-color: var(--brand-primary);
  border-radius: 999px;
}

.font-bold {
  font-weight: 700;
}

.font-semibold {
  font-weight: 600;
}
</style>
