<script setup lang="ts">
import { Check, Download, Eye, Search as SearchIcon, X } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, pembayaranApi } from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type { Pembayaran, StatusBayar } from '../../types/spmb';
import { downloadCsvFile } from '../../utils/csvExport';
import {
  formatMetodeBayar,
  formatRupiah,
  formatStatusBayar,
  formatTanggal,
} from '../../utils/formatters';

const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<Pembayaran[]>([]);
const previewPay = ref<Pembayaran | null>(null);

const filters = reactive({
  statusBayar: '',
  search: '',
});

async function loadPayments() {
  loading.value = true;
  try {
    rows.value = await pembayaranApi.listAdmin({
      statusBayar: (filters.statusBayar || undefined) as StatusBayar | undefined,
      search: filters.search || undefined,
    });
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat data pembayaran.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(loadPayments);

async function verify(id: number, status: 'LUNAS' | 'DITOLAK') {
  try {
    await pembayaranApi.verify(id, status);
    toastStore.show(`Status pembayaran berhasil diubah menjadi ${status}.`, 'success');
    await loadPayments();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memverifikasi pembayaran.',
      'error',
    );
  }
}

function exportPembayaranCsv() {
  if (rows.value.length === 0) return;
  downloadCsvFile(
    `spmb-pembayaran-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Kode Invoice',
      'No. Pendaftaran',
      'Nama Pendaftar',
      'Jalur Seleksi',
      'Jurusan SMK',
      'Nominal (Rp)',
      'Metode Pembayaran',
      'Status Pembayaran',
      'Waktu Bayar',
    ],
    rows.value.map((pay) => [
      pay.kodeInvoice,
      pay.pendaftaran?.noPendaftaran ?? '',
      pay.pendaftaran?.pendaftar?.namaLengkap ?? '',
      pay.pendaftaran?.jalur?.namaJalur ?? '',
      pay.pendaftaran?.prodi?.namaProdi ?? '',
      Number(pay.jumlahBayar ?? 0),
      formatMetodeBayar(pay.metodePembayaran),
      formatStatusBayar(pay.statusBayar),
      formatTanggal(pay.waktuBayar, true),
    ]),
  );
  toastStore.show(`Berhasil mengekspor ${rows.value.length} transaksi ke CSV.`, 'success');
}
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Verifikasi Pembayaran Pendaftaran</h1>
        <p class="text-muted">
          Periksa resi atau bukti transfer yang diunggah peserta dan konfirmasi pelunasan invoice.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-secondary"
        :disabled="loading || rows.length === 0"
        @click="exportPembayaranCsv"
      >
        <Download :size="17" aria-hidden="true" />
        Unduh Laporan CSV ({{ rows.length }})
      </button>
    </div>

    <search class="card mt-6">
      <form class="filter-row" @submit.prevent="loadPayments">
        <div class="field">
          <label for="pay-search">Cari Invoice / No. / Nama</label>
          <input
            id="pay-search"
            v-model="filters.search"
            type="search"
            class="field-control"
            placeholder="INV-2026-..."
          />
        </div>

        <div class="field">
          <label for="pay-status">Filter Status Pembayaran</label>
          <select id="pay-status" v-model="filters.statusBayar" class="field-control">
            <option value="">Semua Status</option>
            <option value="MENUNGGU_KONFIRMASI">Menunggu Konfirmasi</option>
            <option value="BELUM_BAYAR">Belum Bayar</option>
            <option value="LUNAS">Lunas</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>

        <div class="flex items-end">
          <button type="submit" class="btn btn-primary">
            <SearchIcon :size="16" aria-hidden="true" />
            Cari
          </button>
        </div>
      </form>
    </search>

    <section class="card mt-6" aria-label="Daftar Transaksi Pembayaran">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Antrian &amp; Riwayat Pembayaran ({{ rows.length }} transaksi)</caption>
          <thead>
            <tr>
              <th scope="col">Kode Invoice</th>
              <th scope="col">Pendaftar</th>
              <th scope="col">Jalur &amp; Jurusan</th>
              <th scope="col">Nominal</th>
              <th scope="col">Metode</th>
              <th scope="col">Status</th>
              <th scope="col">Waktu Bayar</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="text-muted">Memuat data transaksi...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="8" class="text-muted">Belum ada transaksi sesuai filter.</td>
            </tr>
            <tr v-for="pay in rows" :key="pay.id">
              <th scope="row" class="mono">{{ pay.kodeInvoice }}</th>
              <td data-label="Pendaftar">
                <strong>{{ pay.pendaftaran?.pendaftar?.namaLengkap }}</strong>
                <div class="mono text-xs text-muted">{{ pay.pendaftaran?.noPendaftaran }}</div>
              </td>
              <td data-label="Jalur & Jurusan">
                <div>{{ pay.pendaftaran?.prodi?.namaProdi }}</div>
                <div class="text-xs text-muted">{{ pay.pendaftaran?.jalur?.namaJalur }}</div>
              </td>
              <td data-label="Nominal" class="tabular font-bold">
                {{ formatRupiah(pay.jumlahBayar) }}
              </td>
              <td data-label="Metode">{{ formatMetodeBayar(pay.metodePembayaran) }}</td>
              <td data-label="Status">
                <StatusBadge :status="pay.statusBayar" kind="bayar" />
              </td>
              <td data-label="Waktu Bayar">{{ formatTanggal(pay.waktuBayar, true) }}</td>
              <td data-label="Aksi">
                <div class="flex flex-wrap gap-2">
                  <button
                    v-if="pay.buktiBayarPath"
                    type="button"
                    class="btn btn-secondary btn-sm"
                    @click="previewPay = pay"
                  >
                    <Eye :size="14" aria-hidden="true" />
                    Bukti
                  </button>
                  <button
                    v-if="pay.statusBayar === 'MENUNGGU_KONFIRMASI'"
                    type="button"
                    class="btn btn-primary btn-sm"
                    @click="verify(pay.id, 'LUNAS')"
                  >
                    <Check :size="14" aria-hidden="true" />
                    Konfirmasi Lunas
                  </button>
                  <button
                    v-if="pay.statusBayar === 'MENUNGGU_KONFIRMASI'"
                    type="button"
                    class="btn btn-danger btn-sm"
                    @click="verify(pay.id, 'DITOLAK')"
                  >
                    <X :size="14" aria-hidden="true" />
                    Tolak
                  </button>
                  <span
                    v-if="pay.statusBayar === 'BELUM_BAYAR'"
                    class="text-xs text-muted"
                  >
                    Menunggu pengajuan pendaftar
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <BaseDialog
      :open="Boolean(previewPay)"
      :title="`Bukti Pembayaran ${previewPay?.kodeInvoice || ''}`"
      wide
      @close="previewPay = null"
    >
      <div v-if="previewPay?.buktiBayarPath" class="preview-box">
        <iframe
          v-if="previewPay.buktiBayarPath.toLowerCase().endsWith('.pdf')"
          :src="previewPay.buktiBayarPath"
          title="Bukti pembayaran PDF"
          class="preview-iframe"
        ></iframe>
        <img v-else :src="previewPay.buktiBayarPath" alt="Bukti pembayaran" class="preview-img" />
      </div>
      <template #footer>
        <button
          v-if="previewPay && previewPay.statusBayar === 'MENUNGGU_KONFIRMASI'"
          type="button"
          class="btn btn-primary"
          @click="verify(previewPay.id, 'LUNAS'); previewPay = null"
        >
          Konfirmasi Lunas
        </button>
        <button type="button" class="btn btn-secondary" @click="previewPay = null">Tutup</button>
      </template>
    </BaseDialog>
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

.filter-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr auto;
  align-items: end;
  gap: 1rem;
}

.filter-row .field {
  min-inline-size: 0;
}

.filter-row .btn {
  min-block-size: 46px;
}

.font-bold {
  font-weight: 700;
}

.preview-box {
  display: flex;
  justify-content: center;
}

.preview-img {
  max-block-size: 62dvh;
  object-fit: contain;
}

.preview-iframe {
  inline-size: 100%;
  block-size: 62dvh;
  border: 0;
}

@media (max-width: 720px) {
  .filter-row {
    grid-template-columns: 1fr;
  }
}
</style>
