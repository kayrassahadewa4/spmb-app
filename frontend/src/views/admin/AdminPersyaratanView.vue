<script setup lang="ts">
import { Edit3, FileCheck, Plus, Trash2 } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, persyaratanApi } from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type { Persyaratan } from '../../types/spmb';
import { formatUkuranKb } from '../../utils/formatters';

const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<Persyaratan[]>([]);
const modalOpen = ref(false);
const editingId = ref<number | null>(null);
const deleteTarget = ref<Persyaratan | null>(null);
const isSaving = ref(false);

const form = reactive({
  kode: '',
  nama: '',
  deskripsi: '',
  wajib: true,
  formatDiizinkan: 'pdf,jpg,jpeg,png',
  ukuranMaksimalKb: 2048,
  urutan: 1,
  isAktif: true,
});

async function loadData() {
  loading.value = true;
  try {
    rows.value = await persyaratanApi.listAdmin();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat data persyaratan.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);

function openCreate() {
  editingId.value = null;
  form.kode = '';
  form.nama = '';
  form.deskripsi = '';
  form.wajib = true;
  form.formatDiizinkan = 'pdf,jpg,jpeg,png';
  form.ukuranMaksimalKb = 2048;
  form.urutan = rows.value.length + 1;
  form.isAktif = true;
  modalOpen.value = true;
}

function openEdit(item: Persyaratan) {
  editingId.value = item.id;
  form.kode = item.kode;
  form.nama = item.nama;
  form.deskripsi = item.deskripsi;
  form.wajib = item.wajib;
  form.formatDiizinkan = item.formatDiizinkan;
  form.ukuranMaksimalKb = item.ukuranMaksimalKb;
  form.urutan = item.urutan;
  form.isAktif = item.isAktif;
  modalOpen.value = true;
}

async function handleSave() {
  isSaving.value = true;
  try {
    const payload = {
      kode: form.kode,
      nama: form.nama,
      deskripsi: form.deskripsi,
      wajib: form.wajib,
      formatDiizinkan: form.formatDiizinkan,
      ukuranMaksimalKb: Number(form.ukuranMaksimalKb),
      urutan: Number(form.urutan),
      isAktif: form.isAktif,
    };
    if (editingId.value) {
      await persyaratanApi.update(editingId.value, payload);
      toastStore.show('Persyaratan berkas berhasil diperbarui.', 'success');
    } else {
      await persyaratanApi.create(payload);
      toastStore.show('Persyaratan berkas baru berhasil ditambahkan.', 'success');
    }
    modalOpen.value = false;
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menyimpan persyaratan.',
      'error',
    );
  } finally {
    isSaving.value = false;
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  try {
    await persyaratanApi.remove(deleteTarget.value.id);
    toastStore.show('Persyaratan berhasil dihapus.', 'success');
    deleteTarget.value = null;
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menghapus persyaratan.',
      'error',
    );
    deleteTarget.value = null;
  }
}
</script>

<template>
  <AppLayout>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="flex items-center gap-2">
          <FileCheck :size="24" aria-hidden="true" />
          Manajemen Persyaratan Berkas
        </h1>
        <p class="text-muted">
          Kelola daftar persyaratan dokumen SPMB, sifat wajib/opsional, format diizinkan, serta batas ukuran file.
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">
        <Plus :size="17" aria-hidden="true" />
        Tambah Persyaratan
      </button>
    </div>

    <section class="card mt-6" aria-label="Daftar Persyaratan Berkas">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Master Persyaratan Berkas SPMB ({{ rows.length }} item)</caption>
          <thead>
            <tr>
              <th scope="col">Urut</th>
              <th scope="col">Kode &amp; Nama Berkas</th>
              <th scope="col">Wajib</th>
              <th scope="col">Format Diizinkan</th>
              <th scope="col">Maks Ukuran</th>
              <th scope="col">Status</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="text-muted">Memuat data persyaratan...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="7" class="text-muted">Belum ada persyaratan berkas.</td>
            </tr>
            <tr v-for="item in rows" :key="item.id">
              <td data-label="Urut" class="tabular font-bold">{{ item.urutan }}</td>
              <th scope="row">
                <div>
                  <strong>{{ item.nama }}</strong>
                  <span class="mono block text-xs text-muted">{{ item.kode }}</span>
                </div>
              </th>
              <td data-label="Wajib">
                <span
                  class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                  :class="
                    item.wajib
                      ? 'bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                      : 'bg-[var(--bg-subtle)] text-muted'
                  "
                >
                  {{ item.wajib ? 'Wajib' : 'Opsional' }}
                </span>
              </td>
              <td data-label="Format" class="mono text-xs uppercase">
                {{ item.formatDiizinkan }}
              </td>
              <td data-label="Maks Ukuran" class="tabular">
                {{ formatUkuranKb(item.ukuranMaksimalKb) }}
              </td>
              <td data-label="Status">
                <StatusBadge :status="String(item.isAktif)" kind="boolean" />
              </td>
              <td data-label="Aksi">
                <div class="flex gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" @click="openEdit(item)">
                    <Edit3 :size="14" aria-hidden="true" />
                    Ubah
                  </button>
                  <button type="button" class="btn btn-danger btn-sm" @click="deleteTarget = item">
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
      :title="editingId ? 'Ubah Persyaratan Berkas' : 'Tambah Persyaratan Berkas'"
      @close="modalOpen = false"
    >
      <form class="form-stack" @submit.prevent="handleSave">
        <div class="form-grid">
          <div class="field">
            <label for="req-kode">Kode Syarat</label>
            <input
              id="req-kode"
              v-model="form.kode"
              type="text"
              class="field-control mono"
              placeholder="Mis. AKTA_KELAHIRAN"
              required
            />
          </div>
          <div class="field">
            <label for="req-urut">Urutan Tampil</label>
            <input
              id="req-urut"
              v-model.number="form.urutan"
              type="number"
              min="1"
              class="field-control tabular"
              required
            />
          </div>
        </div>

        <div class="field">
          <label for="req-nama">Nama Persyaratan</label>
          <input
            id="req-nama"
            v-model="form.nama"
            type="text"
            class="field-control"
            placeholder="Contoh: Scan Kartu Keluarga"
            required
          />
        </div>

        <div class="field">
          <label for="req-desc">Keterangan / Instruksi Dokumen</label>
          <textarea
            id="req-desc"
            v-model="form.deskripsi"
            class="field-control"
            required
          ></textarea>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="req-format">Format Diizinkan (pisahkan koma)</label>
            <input
              id="req-format"
              v-model="form.formatDiizinkan"
              type="text"
              class="field-control mono"
              placeholder="pdf,jpg,jpeg,png"
              required
            />
          </div>
          <div class="field">
            <label for="req-maxkb">Ukuran Maksimal (KB)</label>
            <input
              id="req-maxkb"
              v-model.number="form.ukuranMaksimalKb"
              type="number"
              min="100"
              max="10240"
              class="field-control tabular"
              required
            />
          </div>
        </div>

        <div class="flex flex-wrap gap-3">
          <label class="radio-pill">
            <input v-model="form.wajib" type="checkbox" />
            <span>Dokumen Wajib Diunggah</span>
          </label>
          <label class="radio-pill">
            <input v-model="form.isAktif" type="checkbox" />
            <span>Status Aktif</span>
          </label>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="modalOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary" :disabled="isSaving">
            {{ isSaving ? 'Menyimpan...' : 'Simpan Persyaratan' }}
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="Boolean(deleteTarget)"
      title="Hapus Persyaratan Berkas"
      @close="deleteTarget = null"
    >
      <p>
        Yakin ingin menghapus persyaratan <strong>{{ deleteTarget?.nama }}</strong>?
      </p>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="deleteTarget = null">Batal</button>
        <button type="button" class="btn btn-danger" @click="confirmDelete">Hapus</button>
      </template>
    </BaseDialog>
  </AppLayout>
</template>
