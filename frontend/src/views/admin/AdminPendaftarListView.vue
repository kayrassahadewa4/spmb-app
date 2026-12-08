<script setup lang="ts">
import { ArrowRight, Download, Search as SearchIcon } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import {
  ApiError,
  jalurApi,
  pendaftaranApi,
  prodiApi,
} from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type {
  JalurSeleksi,
  Pendaftaran,
  ProgramStudi,
  StatusKelulusan,
  StatusPendaftaran,
} from '../../types/spmb';
import { downloadCsvFile } from '../../utils/csvExport';
import {
  formatStatusBayar,
  formatStatusDaftarUlang,
  formatStatusKelulusan,
  formatStatusPendaftaran,
  formatTanggal,
} from '../../utils/formatters';

const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<Pendaftaran[]>([]);
const jalurs = ref<JalurSeleksi[]>([]);
const prodis = ref<ProgramStudi[]>([]);

const filters = reactive({
  search: '',
  jalurId: '',
  prodiId: '',
  statusPendaftaran: '',
  statusKelulusan: '',
});

async function loadList() {
  loading.value = true;
  try {
    rows.value = await pendaftaranApi.listAdmin({
      search: filters.search || undefined,
      jalurId: filters.jalurId ? Number(filters.jalurId) : undefined,
      prodiId: filters.prodiId ? Number(filters.prodiId) : undefined,
      statusPendaftaran: (filters.statusPendaftaran || undefined) as StatusPendaftaran | undefined,
      statusKelulusan: (filters.statusKelulusan || undefined) as StatusKelulusan | undefined,
    });
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat data pendaftaran.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const [jalurList, prodiList] = await Promise.all([
      jalurApi.listAdmin(),
      prodiApi.listAdmin(),
    ]);
    jalurs.value = jalurList;
    prodis.value = prodiList;
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat opsi filter.',
      'error',
    );
  } finally {
    await loadList();
  }
});

function exportPendaftarCsv() {
  if (rows.value.length === 0) return;
  downloadCsvFile(
    `spmb-pendaftar-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'No. Pendaftaran',
      'Tanggal Daftar',
      'Nama Lengkap',
      'NIK',
      'NISN',
      'Jenis Kelamin',
      'Asal Sekolah',
      'No. HP',
      'Email Akun',
      'Jalur Seleksi',
      'Jurusan SMK',
      'Status Bayar',
      'Status Verifikasi',
      'Status Kelulusan',
      'Status Daftar Ulang',
      'Nilai Akhir',
      'Catatan Verifikator',
    ],
    rows.value.map((r) => [
      r.noPendaftaran,
      formatTanggal(r.tanggalDaftar, true),
      r.pendaftar?.namaLengkap ?? '',
      r.pendaftar?.nik ?? '',
      r.pendaftar?.nisn ?? '',
      r.pendaftar?.jenisKelamin === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan',
      r.pendaftar?.asalSekolah ?? '',
      r.pendaftar?.noHp ?? '',
      r.pendaftar?.user?.email ?? '',
      r.jalur?.namaJalur ?? '',
      r.prodi ? `${r.prodi.kodeProdi} - ${r.prodi.namaProdi}` : '',
      formatStatusBayar(r.pembayaran?.[0]?.statusBayar || 'BELUM_BAYAR'),
      formatStatusPendaftaran(r.statusPendaftaran),
      formatStatusKelulusan(r.statusKelulusan),
      r.statusKelulusan === 'LULUS' ? formatStatusDaftarUlang(r.statusDaftarUlang) : '-',
      r.nilaiSeleksi?.nilaiAkhir ?? '-',
      r.catatanVerifikator ?? '',
    ]),
  );
  toastStore.show(`Berhasil mengekspor ${rows.value.length} data pendaftar ke CSV.`, 'success');
}
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Data &amp; Verifikasi Pendaftar</h1>
        <p class="text-muted">
          Saring pengajuan berdasarkan jalur seleksi, jurusan SMK, dan status verifikasi berkas.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-secondary"
        :disabled="loading || rows.length === 0"
        @click="exportPendaftarCsv"
      >
        <Download :size="17" aria-hidden="true" />
        Unduh CSV ({{ rows.length }})
      </button>
    </div>

    <search class="card mt-6">
      <form class="filter-grid" @submit.prevent="loadList">
        <div class="field">
          <label for="filter-search">Cari Nama / No. / NISN</label>
          <input
            id="filter-search"
            v-model="filters.search"
            type="search"
            class="field-control"
            placeholder="Ketik kata kunci..."
          />
        </div>

        <div class="field">
          <label for="filter-jalur">Jalur Seleksi</label>
          <select id="filter-jalur" v-model="filters.jalurId" class="field-control">
            <option value="">Semua Jalur</option>
            <option v-for="j in jalurs" :key="j.id" :value="String(j.id)">
              {{ j.namaJalur }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="filter-prodi">Jurusan SMK</label>
          <select id="filter-prodi" v-model="filters.prodiId" class="field-control">
            <option value="">Semua Jurusan</option>
            <option v-for="p in prodis" :key="p.id" :value="String(p.id)">
              {{ p.kodeProdi }} — {{ p.namaProdi }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="filter-status-reg">Status Verifikasi</label>
          <select id="filter-status-reg" v-model="filters.statusPendaftaran" class="field-control">
            <option value="">Semua Status</option>
            <option value="DRAFT">Draf</option>
            <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
            <option value="PERLU_REVISI">Perlu Revisi</option>
            <option value="TERVERIFIKASI">Terverifikasi</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>

        <div class="field">
          <label for="filter-status-lulus">Status Kelulusan</label>
          <select id="filter-status-lulus" v-model="filters.statusKelulusan" class="field-control">
            <option value="">Semua Status</option>
            <option value="PROSES_SELEKSI">Dalam Seleksi</option>
            <option value="LULUS">Lulus</option>
            <option value="CADANGAN">Cadangan</option>
            <option value="TIDAK_LULUS">Tidak Lulus</option>
          </select>
        </div>

        <div class="flex items-end">
          <button type="submit" class="btn btn-primary" style="inline-size: 100%;">
            <SearchIcon :size="17" aria-hidden="true" />
            Terapkan Filter
          </button>
        </div>
      </form>
    </search>

    <section class="card mt-6" aria-label="Tabel Daftar Pendaftar">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Daftar Pengajuan Pendaftaran Masuk ({{ rows.length }} data)</caption>
          <thead>
            <tr>
              <th scope="col">No. Pendaftaran</th>
              <th scope="col">Nama Pendaftar</th>
              <th scope="col">Jalur &amp; Jurusan</th>
              <th scope="col">Pembayaran</th>
              <th scope="col">Verifikasi</th>
              <th scope="col">Kelulusan</th>
              <th scope="col">Tanggal</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="text-muted">Memuat data...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="8" class="text-muted">Tidak ditemukan pendaftaran sesuai filter.</td>
            </tr>
            <tr v-for="reg in rows" :key="reg.id">
              <th scope="row" class="mono">{{ reg.noPendaftaran }}</th>
              <td data-label="Nama">
                <strong>{{ reg.pendaftar?.namaLengkap }}</strong>
                <div class="text-xs text-muted">{{ reg.pendaftar?.asalSekolah }}</div>
              </td>
              <td data-label="Jalur & Jurusan">
                <div>{{ reg.prodi?.namaProdi }}</div>
                <div class="text-xs text-muted">{{ reg.jalur?.kodeJalur }}</div>
              </td>
              <td data-label="Pembayaran">
                <StatusBadge
                  :status="reg.pembayaran?.[0]?.statusBayar || 'BELUM_BAYAR'"
                  kind="bayar"
                />
              </td>
              <td data-label="Verifikasi">
                <StatusBadge :status="reg.statusPendaftaran" kind="pendaftaran" />
              </td>
              <td data-label="Kelulusan">
                <div class="flex flex-col items-start gap-1">
                  <StatusBadge :status="reg.statusKelulusan" kind="kelulusan" />
                  <StatusBadge
                    v-if="reg.statusKelulusan === 'LULUS'"
                    :status="reg.statusDaftarUlang"
                    kind="daftarUlang"
                  />
                </div>
              </td>
              <td data-label="Tanggal">{{ formatTanggal(reg.tanggalDaftar) }}</td>
              <td data-label="Aksi">
                <router-link :to="`/admin/pendaftaran/${reg.id}`" class="btn btn-secondary btn-sm">
                  Detail
                  <ArrowRight :size="14" aria-hidden="true" />
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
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

.filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: end;
  gap: 1rem;
}

.filter-grid .field {
  min-inline-size: 0;
}

.filter-grid .btn {
  min-block-size: 46px;
}

@media (max-width: 960px) {
  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 580px) {
  .filter-grid {
    grid-template-columns: 1fr;
  }
}
</style>
