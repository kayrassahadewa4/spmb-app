<script setup lang="ts">
import { Edit3, Plus, Trash2 } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, jalurApi } from '../../services/api';
import { usePublicDataStore } from '../../stores/publicData';
import { useToastStore } from '../../stores/toast';
import type { JalurSeleksi } from '../../types/spmb';
import { formatDateInput, formatRupiah, formatTanggal } from '../../utils/formatters';

const publicData = usePublicDataStore();
const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<JalurSeleksi[]>([]);
const modalOpen = ref(false);
const editingId = ref<number | null>(null);
const deleteTarget = ref<JalurSeleksi | null>(null);
const isSaving = ref(false);

const form = reactive({
  kodeJalur: '',
  namaJalur: '',
  tahunAkademik: '2026/2027',
  biayaPendaftaran: 0,
  tanggalBuka: '',
  tanggalTutup: '',
  isAktif: true,
});

async function loadData() {
  loading.value = true;
  try {
    rows.value = await jalurApi.listAdmin();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat daftar jalur seleksi.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);

function openCreate() {
  editingId.value = null;
  form.kodeJalur = '';
  form.namaJalur = '';
  form.tahunAkademik = '2026/2027';
  form.biayaPendaftaran = 250000;
  form.tanggalBuka = '2026-11-01';
  form.tanggalTutup = '2027-06-30';
  form.isAktif = true;
  modalOpen.value = true;
}

function openEdit(item: JalurSeleksi) {
  editingId.value = item.id;
  form.kodeJalur = item.kodeJalur;
  form.namaJalur = item.namaJalur;
  form.tahunAkademik = item.tahunAkademik;
  form.biayaPendaftaran = Number(item.biayaPendaftaran);
  form.tanggalBuka = formatDateInput(item.tanggalBuka);
  form.tanggalTutup = formatDateInput(item.tanggalTutup);
  form.isAktif = item.isAktif;
  modalOpen.value = true;
}

async function handleSave() {
  if (!form.tanggalBuka || !form.tanggalTutup || form.tanggalTutup < form.tanggalBuka) {
    toastStore.show('Tanggal tutup harus lebih lambat daripada tanggal buka.', 'error');
    return;
  }

  isSaving.value = true;
  try {
    const payload = {
      kodeJalur: form.kodeJalur,
      namaJalur: form.namaJalur,
      tahunAkademik: form.tahunAkademik,
      biayaPendaftaran: Number(form.biayaPendaftaran),
      tanggalBuka: new Date(`${form.tanggalBuka}T00:00:00.000Z`).toISOString(),
      tanggalTutup: new Date(`${form.tanggalTutup}T23:59:59.000Z`).toISOString(),
      isAktif: form.isAktif,
    };

    if (editingId.value) {
      await jalurApi.update(editingId.value, payload);
      toastStore.show('Jalur seleksi berhasil diperbarui.', 'success');
    } else {
      await jalurApi.create(payload);
      toastStore.show('Jalur seleksi baru berhasil ditambahkan.', 'success');
    }
    modalOpen.value = false;
    publicData.invalidate();
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menyimpan jalur seleksi.',
      'error',
    );
  } finally {
    isSaving.value = false;
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  try {
    await jalurApi.remove(deleteTarget.value.id);
    toastStore.show('Jalur seleksi berhasil dihapus.', 'success');
    deleteTarget.value = null;
    publicData.invalidate();
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menghapus jalur seleksi.',
      'error',
    );
    deleteTarget.value = null;
  }
}
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Manajemen Jalur Seleksi</h1>
        <p class="text-muted">
          Atur jalur penerimaan, biaya pendaftaran, jadwal buka–tutup, dan status aktif jalur.
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">
        <Plus :size="17" aria-hidden="true" />
        Tambah Jalur Seleksi
      </button>
    </div>

    <section class="card mt-6" aria-label="Daftar Jalur Seleksi">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Master Jalur Seleksi SPMB ({{ rows.length }} jalur)</caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Nama Jalur</th>
              <th scope="col">Tahun Ajaran</th>
              <th scope="col">Biaya</th>
              <th scope="col">Jadwal Buka – Tutup</th>
              <th scope="col">Pendaftar</th>
              <th scope="col">Status</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="text-muted">Memuat data jalur...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="8" class="text-muted">Belum ada data jalur seleksi.</td>
            </tr>
            <tr v-for="item in rows" :key="item.id">
              <th scope="row" class="mono">{{ item.kodeJalur }}</th>
              <td data-label="Nama Jalur"><strong>{{ item.namaJalur }}</strong></td>
              <td data-label="Tahun Ajaran">{{ item.tahunAkademik }}</td>
              <td data-label="Biaya" class="tabular">{{ formatRupiah(item.biayaPendaftaran) }}</td>
              <td data-label="Jadwal">
                {{ formatTanggal(item.tanggalBuka) }} – {{ formatTanggal(item.tanggalTutup) }}
              </td>
              <td data-label="Pendaftar" class="tabular">{{ item._count?.pendaftarans ?? 0 }}</td>
              <td data-label="Status">
                <StatusBadge :status="String(item.isAktif)" kind="boolean" />
              </td>
              <td data-label="Aksi">
                <div class="flex gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" @click="openEdit(item)">
                    <Edit3 :size="14" aria-hidden="true" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    class="btn btn-danger btn-sm"
                    @click="deleteTarget = item"
                  >
                    <Trash2 :size="14" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <BaseDialog
      :open="modalOpen"
      :title="editingId ? 'Ubah Jalur Seleksi' : 'Tambah Jalur Seleksi'"
      @close="modalOpen = false"
    >
      <form class="form-stack" @submit.prevent="handleSave">
        <div class="form-grid">
          <div class="field">
            <label for="jalur-kode">Kode Jalur</label>
            <input
              id="jalur-kode"
              v-model="form.kodeJalur"
              type="text"
              class="field-control mono"
              required
            />
          </div>
          <div class="field">
            <label for="jalur-tahun">Tahun Ajaran</label>
            <input
              id="jalur-tahun"
              v-model="form.tahunAkademik"
              type="text"
              class="field-control"
              required
            />
          </div>
        </div>

        <div class="field">
          <label for="jalur-nama">Nama Jalur Seleksi</label>
          <input
            id="jalur-nama"
            v-model="form.namaJalur"
            type="text"
            class="field-control"
            required
          />
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="jalur-biaya">Biaya Pendaftaran (IDR)</label>
            <input
              id="jalur-biaya"
              v-model.number="form.biayaPendaftaran"
              type="number"
              min="0"
              step="1000"
              class="field-control tabular"
              required
            />
          </div>
          <div class="field">
            <span class="field-label">Status Jalur</span>
            <label class="radio-pill mt-1">
              <input v-model="form.isAktif" type="checkbox" />
              <span>Aktif / Dibuka untuk Pendaftar</span>
            </label>
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="jalur-buka">Tanggal Buka</label>
            <input
              id="jalur-buka"
              v-model="form.tanggalBuka"
              type="date"
              class="field-control"
              required
            />
          </div>
          <div class="field">
            <label for="jalur-tutup">Tanggal Tutup</label>
            <input
              id="jalur-tutup"
              v-model="form.tanggalTutup"
              type="date"
              class="field-control"
              required
            />
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="modalOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary" :disabled="isSaving">
            {{ isSaving ? 'Menyimpan...' : 'Simpan Jalur' }}
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="Boolean(deleteTarget)"
      title="Hapus Jalur Seleksi"
      @close="deleteTarget = null"
    >
      <p>
        Yakin ingin menghapus jalur <strong>{{ deleteTarget?.namaJalur }}</strong>? Jalur yang
        sudah memiliki pendaftaran tidak dapat dihapus.
      </p>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="deleteTarget = null">Batal</button>
        <button type="button" class="btn btn-danger" @click="confirmDelete">Hapus</button>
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
</style>
