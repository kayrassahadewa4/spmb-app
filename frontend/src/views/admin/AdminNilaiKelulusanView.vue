<script setup lang="ts">
import {
  ArrowUpCircle,
  Award,
  Calculator,
  Download,
  Search as SearchIcon,
  Sparkles,
} from 'lucide-vue-next';
import { computed, onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import {
  ApiError,
  jalurApi,
  nilaiApi,
  pendaftaranApi,
  prodiApi,
} from '../../services/api';
import { usePublicDataStore } from '../../stores/publicData';
import { useToastStore } from '../../stores/toast';
import type {
  JalurSeleksi,
  Pendaftaran,
  ProgramStudi,
  StatusKelulusan,
} from '../../types/spmb';
import { downloadCsvFile } from '../../utils/csvExport';
import {
  formatStatusDaftarUlang,
  formatStatusKelulusan,
} from '../../utils/formatters';

const publicData = usePublicDataStore();
const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<Pendaftaran[]>([]);
const prodis = ref<ProgramStudi[]>([]);
const jalurs = ref<JalurSeleksi[]>([]);

const filters = reactive({
  prodiId: '',
  jalurId: '',
  search: '',
});

const editTarget = ref<Pendaftaran | null>(null);
const scoreForm = reactive({
  nilaiRapor: 0,
  nilaiUjianCbt: 0,
  nilaiWawancara: 0,
  catatanPenguji: '',
  statusKelulusan: 'PROSES_SELEKSI' as StatusKelulusan,
});
const isSavingScore = ref(false);

const batchDialogOpen = ref(false);
const batchForm = reactive({
  prodiId: '',
  cadanganLimit: 2,
});
const isRunningBatch = ref(false);

const promosiDialogOpen = ref(false);
const promosiProdiId = ref('');
const isRunningPromosi = ref(false);

const liveNilaiAkhir = computed(() => {
  const total =
    Number(scoreForm.nilaiRapor || 0) * 0.3 +
    Number(scoreForm.nilaiUjianCbt || 0) * 0.45 +
    Number(scoreForm.nilaiWawancara || 0) * 0.25;
  return (Math.round(total * 100) / 100).toFixed(2);
});

async function loadList() {
  loading.value = true;
  try {
    rows.value = await nilaiApi.listAdmin({
      prodiId: filters.prodiId ? Number(filters.prodiId) : undefined,
      jalurId: filters.jalurId ? Number(filters.jalurId) : undefined,
      search: filters.search || undefined,
    });
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat daftar peserta terverifikasi.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const [prodiList, jalurList] = await Promise.all([
      prodiApi.listAdmin(),
      jalurApi.listAdmin(),
    ]);
    prodis.value = prodiList;
    jalurs.value = jalurList;
    if (prodiList.length > 0) {
      batchForm.prodiId = String(prodiList[0].id);
      promosiProdiId.value = String(prodiList[0].id);
    }
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat referensi jurusan dan jalur.',
      'error',
    );
  } finally {
    await loadList();
  }
});

function openScoreModal(reg: Pendaftaran) {
  editTarget.value = reg;
  scoreForm.nilaiRapor = Number(reg.nilaiSeleksi?.nilaiRapor ?? 0);
  scoreForm.nilaiUjianCbt = Number(reg.nilaiSeleksi?.nilaiUjianCbt ?? 0);
  scoreForm.nilaiWawancara = Number(reg.nilaiSeleksi?.nilaiWawancara ?? 0);
  scoreForm.catatanPenguji = reg.nilaiSeleksi?.catatanPenguji || '';
  scoreForm.statusKelulusan = reg.statusKelulusan;
}

async function saveScoreAndDecision() {
  if (!editTarget.value) return;
  isSavingScore.value = true;
  let scoreSaved = false;
  try {
    await nilaiApi.upsert(editTarget.value.id, {
      nilaiRapor: Number(scoreForm.nilaiRapor),
      nilaiUjianCbt: Number(scoreForm.nilaiUjianCbt),
      nilaiWawancara: Number(scoreForm.nilaiWawancara),
      catatanPenguji: scoreForm.catatanPenguji || undefined,
    });
    scoreSaved = true;
    await pendaftaranApi.updateKelulusan(editTarget.value.id, {
      statusKelulusan: scoreForm.statusKelulusan,
    });
    toastStore.show('Nilai seleksi dan status kelulusan berhasil disimpan.', 'success');
    editTarget.value = null;
    publicData.invalidate();
    await loadList();
  } catch (err) {
    if (scoreSaved) {
      await loadList();
    }
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menyimpan nilai seleksi.',
      'error',
    );
  } finally {
    isSavingScore.value = false;
  }
}

async function runBatchKelulusan() {
  if (!batchForm.prodiId) return;
  isRunningBatch.value = true;
  try {
    const res = await nilaiApi.batchKelulusan({
      prodiId: Number(batchForm.prodiId),
      cadanganLimit: Number(batchForm.cadanganLimit),
    });
    toastStore.show(
      `${res.message} Lulus: ${res.lulusCount}, Cadangan: ${res.cadanganCount}, Tidak Lulus: ${res.tidakLulusCount}.`,
      'success',
      6500,
    );
    batchDialogOpen.value = false;
    publicData.invalidate();
    await loadList();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menjalankan pemeringkatan otomatis.',
      'error',
    );
  } finally {
    isRunningBatch.value = false;
  }
}

async function runPromosiCadangan() {
  if (!promosiProdiId.value) return;
  isRunningPromosi.value = true;
  try {
    const res = await nilaiApi.promosiCadangan(Number(promosiProdiId.value));
    const names = res.promotedStudents.map((s) => s.namaLengkap).join(', ');
    toastStore.show(
      `${res.message}${names ? ` (${names})` : ''}`,
      'success',
      7000,
    );
    promosiDialogOpen.value = false;
    publicData.invalidate();
    await Promise.all([loadList(), prodiApi.listAdmin().then((list) => (prodis.value = list))]);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mempromosikan peserta cadangan.',
      'error',
    );
  } finally {
    isRunningPromosi.value = false;
  }
}

function exportNilaiCsv() {
  if (rows.value.length === 0) return;
  downloadCsvFile(
    `spmb-nilai-kelulusan-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Peringkat',
      'No. Pendaftaran',
      'Nama Peserta',
      'NISN',
      'Asal Sekolah',
      'Jalur Seleksi',
      'Jurusan SMK',
      'Nilai Rapor',
      'Nilai CBT',
      'Nilai Wawancara',
      'Nilai Akhir',
      'Status Kelulusan',
      'Status Daftar Ulang',
      'Catatan Penguji',
    ],
    rows.value.map((reg, index) => [
      index + 1,
      reg.noPendaftaran,
      reg.pendaftar?.namaLengkap ?? '',
      reg.pendaftar?.nisn ?? '',
      reg.pendaftar?.asalSekolah ?? '',
      reg.jalur?.namaJalur ?? '',
      reg.prodi ? `${reg.prodi.kodeProdi} - ${reg.prodi.namaProdi}` : '',
      reg.nilaiSeleksi?.nilaiRapor ?? '-',
      reg.nilaiSeleksi?.nilaiUjianCbt ?? '-',
      reg.nilaiSeleksi?.nilaiWawancara ?? '-',
      reg.nilaiSeleksi?.nilaiAkhir ?? '-',
      formatStatusKelulusan(reg.statusKelulusan),
      reg.statusKelulusan === 'LULUS' ? formatStatusDaftarUlang(reg.statusDaftarUlang) : '-',
      reg.nilaiSeleksi?.catatanPenguji ?? '',
    ]),
  );
  toastStore.show(`Berhasil mengekspor ${rows.value.length} data nilai seleksi ke CSV.`, 'success');
}
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Penilaian Seleksi &amp; Penetapan Kelulusan</h1>
        <p class="text-muted">
          Formula otomatis: <strong>30% Rapor SMP + 45% Tes Potensi (CBT) + 25% Wawancara Kejuruan</strong>.
          Hanya menampilkan calon siswa yang sudah terverifikasi.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn btn-secondary"
          :disabled="loading || rows.length === 0"
          @click="exportNilaiCsv"
        >
          <Download :size="17" aria-hidden="true" />
          Unduh CSV ({{ rows.length }})
        </button>
        <button type="button" class="btn btn-primary" @click="promosiDialogOpen = true">
          <ArrowUpCircle :size="17" aria-hidden="true" />
          Promosi Cadangan
        </button>
        <button type="button" class="btn btn-accent" @click="batchDialogOpen = true">
          <Sparkles :size="17" aria-hidden="true" />
          Penetapan Kelulusan Otomatis (Per Kuota)
        </button>
      </div>
    </div>

    <search class="card mt-6">
      <form class="filter-row" @submit.prevent="loadList">
        <div class="field">
          <label for="nilai-search">Cari Nama / No. / NISN</label>
          <input
            id="nilai-search"
            v-model="filters.search"
            type="search"
            class="field-control"
            placeholder="Nama, NISN, atau SPMB-..."
          />
        </div>
        <div class="field">
          <label for="nilai-prodi">Jurusan SMK</label>
          <select id="nilai-prodi" v-model="filters.prodiId" class="field-control">
            <option value="">Semua Jurusan</option>
            <option v-for="p in prodis" :key="p.id" :value="String(p.id)">
              {{ p.kodeProdi }} — {{ p.namaProdi }} (Kuota: {{ p.kuota }})
            </option>
          </select>
        </div>
        <div class="field">
          <label for="nilai-jalur">Jalur Seleksi</label>
          <select id="nilai-jalur" v-model="filters.jalurId" class="field-control">
            <option value="">Semua Jalur</option>
            <option v-for="j in jalurs" :key="j.id" :value="String(j.id)">
              {{ j.namaJalur }}
            </option>
          </select>
        </div>
        <div class="flex items-end">
          <button type="submit" class="btn btn-primary">
            <SearchIcon :size="16" aria-hidden="true" />
            Filter
          </button>
        </div>
      </form>
    </search>

    <section class="card mt-6" aria-label="Peringkat Nilai Peserta">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Daftar Peserta Terverifikasi (Diurutkan berdasarkan Nilai Akhir)</caption>
          <thead>
            <tr>
              <th scope="col">No. Pendaftaran</th>
              <th scope="col">Nama Peserta</th>
              <th scope="col">Jurusan SMK</th>
              <th scope="col">Rapor SMP</th>
              <th scope="col">Tes CBT</th>
              <th scope="col">Wawancara</th>
              <th scope="col">Nilai Akhir</th>
              <th scope="col">Kelulusan</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="text-muted">Memuat data penilaian...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="9" class="text-muted">
                Belum ada calon murid terverifikasi sesuai filter.
              </td>
            </tr>
            <tr v-for="reg in rows" :key="reg.id">
              <th scope="row" class="mono">{{ reg.noPendaftaran }}</th>
              <td data-label="Nama">
                <strong>{{ reg.pendaftar?.namaLengkap }}</strong>
                <div class="text-xs text-muted">{{ reg.pendaftar?.asalSekolah }}</div>
              </td>
              <td data-label="Jurusan SMK">
                {{ reg.prodi?.namaProdi }}
                <div class="text-xs text-muted">{{ reg.jalur?.kodeJalur }}</div>
              </td>
              <td data-label="Rapor SMP" class="tabular">
                {{ reg.nilaiSeleksi ? reg.nilaiSeleksi.nilaiRapor : '—' }}
              </td>
              <td data-label="Tes CBT" class="tabular">
                {{ reg.nilaiSeleksi ? reg.nilaiSeleksi.nilaiUjianCbt : '—' }}
              </td>
              <td data-label="Wawancara" class="tabular">
                {{ reg.nilaiSeleksi ? reg.nilaiSeleksi.nilaiWawancara : '—' }}
              </td>
              <td data-label="Nilai Akhir" class="tabular">
                <strong class="akhir-score">
                  {{ reg.nilaiSeleksi ? reg.nilaiSeleksi.nilaiAkhir : '—' }}
                </strong>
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
              <td data-label="Aksi">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click="openScoreModal(reg)"
                >
                  <Calculator :size="14" aria-hidden="true" />
                  Input Nilai
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <BaseDialog
      :open="Boolean(editTarget)"
      :title="`Input Nilai: ${editTarget?.pendaftar?.namaLengkap || ''}`"
      @close="editTarget = null"
    >
      <form class="form-stack" @submit.prevent="saveScoreAndDecision">
        <p class="text-sm text-muted">
          <span class="mono">{{ editTarget?.noPendaftaran }}</span> ·
          {{ editTarget?.prodi?.namaProdi }}
        </p>

        <div class="form-grid">
          <div class="field">
            <label for="score-rapor">Nilai Rapor SMP/MTs (0–100)</label>
            <input
              id="score-rapor"
              v-model.number="scoreForm.nilaiRapor"
              type="number"
              step="0.01"
              min="0"
              max="100"
              class="field-control tabular"
              required
            />
          </div>
          <div class="field">
            <label for="score-cbt">Nilai Tes Potensi / CBT (0–100)</label>
            <input
              id="score-cbt"
              v-model.number="scoreForm.nilaiUjianCbt"
              type="number"
              step="0.01"
              min="0"
              max="100"
              class="field-control tabular"
              required
            />
          </div>
          <div class="field">
            <label for="score-wawancara">Nilai Wawancara Kejuruan (0–100)</label>
            <input
              id="score-wawancara"
              v-model.number="scoreForm.nilaiWawancara"
              type="number"
              step="0.01"
              min="0"
              max="100"
              class="field-control tabular"
              required
            />
          </div>
          <div class="field">
            <span class="field-label">Pratinjau Nilai Akhir</span>
            <div class="preview-score-box tabular">{{ liveNilaiAkhir }}</div>
          </div>
        </div>

        <div class="field">
          <label for="score-status">Keputusan Status Kelulusan</label>
          <select id="score-status" v-model="scoreForm.statusKelulusan" class="field-control">
            <option value="PROSES_SELEKSI">Dalam Proses Seleksi</option>
            <option value="LULUS">LULUS</option>
            <option value="CADANGAN">CADANGAN</option>
            <option value="TIDAK_LULUS">TIDAK LULUS</option>
          </select>
        </div>

        <div class="field">
          <label for="score-note">Catatan Tim Penilai</label>
          <textarea
            id="score-note"
            v-model="scoreForm.catatanPenguji"
            class="field-control"
            placeholder="Catatan hasil seleksi & minat kejuruan..."
          ></textarea>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="editTarget = null">Batal</button>
          <button type="submit" class="btn btn-primary" :disabled="isSavingScore">
            {{ isSavingScore ? 'Menyimpan...' : 'Simpan Nilai & Status' }}
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="batchDialogOpen"
      title="Penetapan Kelulusan Otomatis per Jurusan"
      @close="batchDialogOpen = false"
    >
      <form class="form-stack" @submit.prevent="runBatchKelulusan">
        <div class="callout callout-info text-sm">
          <Award :size="18" aria-hidden="true" />
          <span>
            Sistem akan mengurutkan peserta terverifikasi yang sudah memiliki nilai seleksi
            berdasarkan Nilai Akhir tertinggi dan meluluskan sejumlah kuota jurusan SMK.
          </span>
        </div>

        <div class="field">
          <label for="batch-prodi">Pilih Jurusan SMK</label>
          <select id="batch-prodi" v-model="batchForm.prodiId" class="field-control" required>
            <option v-for="p in prodis" :key="p.id" :value="String(p.id)">
              {{ p.kodeProdi }} — {{ p.namaProdi }} (Kuota: {{ p.kuota }} siswa)
            </option>
          </select>
        </div>

        <div class="field">
          <label for="batch-cadangan">Jumlah Kuota Cadangan Tambahan</label>
          <input
            id="batch-cadangan"
            v-model.number="batchForm.cadanganLimit"
            type="number"
            min="0"
            max="50"
            class="field-control tabular"
            required
          />
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="batchDialogOpen = false">
            Batal
          </button>
          <button type="submit" class="btn btn-accent" :disabled="isRunningBatch">
            {{ isRunningBatch ? 'Memproses...' : 'Jalankan Pemeringkatan' }}
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="promosiDialogOpen"
      title="Promosi Peserta Cadangan ke Kuota Kosong"
      @close="promosiDialogOpen = false"
    >
      <form class="form-stack" @submit.prevent="runPromosiCadangan">
        <div class="callout callout-info text-sm">
          <ArrowUpCircle :size="18" aria-hidden="true" />
          <span>
            Jika kuota jurusan belum penuh (termasuk akibat peserta lulus yang mengundurkan diri saat daftar ulang), sistem akan mempromosikan peserta <strong>CADANGAN</strong> dengan nilai akhir tertinggi.
          </span>
        </div>

        <div class="field">
          <label for="promosi-prodi">Pilih Jurusan SMK</label>
          <select id="promosi-prodi" v-model="promosiProdiId" class="field-control" required>
            <option v-for="p in prodis" :key="p.id" :value="String(p.id)">
              {{ p.kodeProdi }} — {{ p.namaProdi }} (Terisi: {{ p.terisiLulus ?? 0 }} / {{ p.kuota }}, Sisa: {{ p.sisaKuota ?? p.kuota }})
            </option>
          </select>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="promosiDialogOpen = false">
            Batal
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isRunningPromosi">
            {{ isRunningPromosi ? 'Memproses...' : 'Promosikan Cadangan Teratas' }}
          </button>
        </div>
      </form>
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
  grid-template-columns: 1.3fr 1fr 1fr auto;
  align-items: end;
  gap: 1rem;
}

.filter-row .field {
  min-inline-size: 0;
}

.filter-row .btn {
  min-block-size: 46px;
}

.akhir-score {
  font-size: 1rem;
  color: var(--brand-primary);
}

.preview-score-box {
  min-block-size: 46px;
  display: flex;
  align-items: center;
  padding-inline: 0.9rem;
  border-radius: var(--radius-sm);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-size: 1.2rem;
  font-weight: 800;
}

@media (max-width: 820px) {
  .filter-row {
    grid-template-columns: 1fr;
  }
}
</style>
