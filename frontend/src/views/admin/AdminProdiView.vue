<script setup lang="ts">
import { Edit3, Film, Plus, Trash2, Upload } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, prodiApi } from '../../services/api';
import { usePublicDataStore } from '../../stores/publicData';
import { useToastStore } from '../../stores/toast';
import type { ProgramStudi } from '../../types/spmb';

const publicData = usePublicDataStore();
const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<ProgramStudi[]>([]);
const modalOpen = ref(false);
const editingId = ref<number | null>(null);
const deleteTarget = ref<ProgramStudi | null>(null);
const isSaving = ref(false);
const isUploadingVideo = ref(false);
const uploadedVideoName = ref('');

const form = reactive({
  kodeProdi: '',
  namaProdi: '',
  jenjang: 'SMK',
  fakultas: '',
  kuota: 72,
  deskripsi: '',
  fotoUrl: '',
  videoUrl: '',
  kataKunciMinat: '',
  isAktif: true,
});

async function loadData() {
  loading.value = true;
  try {
    rows.value = await prodiApi.listAdmin();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat daftar jurusan SMK.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);

function openCreate() {
  editingId.value = null;
  form.kodeProdi = '';
  form.namaProdi = '';
  form.jenjang = 'SMK';
  form.fakultas = '';
  form.kuota = 72;
  form.deskripsi = '';
  form.fotoUrl = '';
  form.videoUrl = '';
  form.kataKunciMinat = '';
  form.isAktif = true;
  uploadedVideoName.value = '';
  modalOpen.value = true;
}

function openEdit(item: ProgramStudi) {
  editingId.value = item.id;
  form.kodeProdi = item.kodeProdi;
  form.namaProdi = item.namaProdi;
  form.jenjang = item.jenjang;
  form.fakultas = item.fakultas;
  form.kuota = item.kuota;
  form.deskripsi = item.deskripsi || '';
  form.fotoUrl = item.fotoUrl || '';
  form.videoUrl = item.videoUrl || '';
  form.kataKunciMinat = item.kataKunciMinat || '';
  form.isAktif = item.isAktif;
  uploadedVideoName.value = '';
  modalOpen.value = true;
}

async function handleVideoFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const allowedExt = ['mp4', 'webm', 'ogg', 'mov'];
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!allowedExt.includes(ext)) {
    toastStore.show('Format video harus MP4, WEBM, OGG, atau MOV.', 'error');
    input.value = '';
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    toastStore.show('Ukuran video maksimal 50 MB.', 'error');
    input.value = '';
    return;
  }

  isUploadingVideo.value = true;
  try {
    const res = await prodiApi.uploadVideo(file);
    form.videoUrl = res.videoUrl;
    uploadedVideoName.value = file.name;
    toastStore.show(`Video "${file.name}" berhasil diunggah. Klik Simpan Jurusan untuk menerapkan.`, 'success');
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengunggah file video.',
      'error',
    );
  } finally {
    isUploadingVideo.value = false;
    input.value = '';
  }
}

async function handleSave() {
  isSaving.value = true;
  try {
    const payload = {
      kodeProdi: form.kodeProdi,
      namaProdi: form.namaProdi,
      jenjang: form.jenjang,
      fakultas: form.fakultas,
      kuota: Number(form.kuota),
      deskripsi: form.deskripsi || undefined,
      fotoUrl: form.fotoUrl || undefined,
      videoUrl: form.videoUrl || undefined,
      kataKunciMinat: form.kataKunciMinat || undefined,
      isAktif: form.isAktif,
    };

    if (editingId.value) {
      await prodiApi.update(editingId.value, payload);
      toastStore.show('Jurusan SMK berhasil diperbarui.', 'success');
    } else {
      await prodiApi.create(payload);
      toastStore.show('Jurusan SMK baru berhasil ditambahkan.', 'success');
    }
    modalOpen.value = false;
    publicData.invalidate();
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menyimpan data jurusan.',
      'error',
    );
  } finally {
    isSaving.value = false;
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  try {
    await prodiApi.remove(deleteTarget.value.id);
    toastStore.show('Jurusan SMK berhasil dihapus.', 'success');
    deleteTarget.value = null;
    publicData.invalidate();
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menghapus jurusan.',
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
        <h1>Manajemen Jurusan SMK &amp; Kuota</h1>
        <p class="text-muted">
          Kelola daftar konsentrasi keahlian SMK Tunas Media, bidang keahlian, serta kuota daya tampung.
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">
        <Plus :size="17" aria-hidden="true" />
        Tambah Jurusan SMK
      </button>
    </div>

    <section class="card mt-6" aria-label="Daftar Jurusan SMK">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Master Jurusan SMK Tunas Media ({{ rows.length }} jurusan)</caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Nama Jurusan / Konsentrasi Keahlian</th>
              <th scope="col">Program</th>
              <th scope="col">Bidang Keahlian</th>
              <th scope="col">Kuota</th>
              <th scope="col">Peminat / Lulus</th>
              <th scope="col">Status</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="text-muted">Memuat data jurusan...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="8" class="text-muted">Belum ada data jurusan SMK.</td>
            </tr>
            <tr v-for="item in rows" :key="item.id">
              <th scope="row" class="mono">{{ item.kodeProdi }}</th>
              <td data-label="Jurusan"><strong>{{ item.namaProdi }}</strong></td>
              <td data-label="Program">{{ item.jenjang }}</td>
              <td data-label="Bidang Keahlian">{{ item.fakultas }}</td>
              <td data-label="Kuota" class="tabular">{{ item.kuota }}</td>
              <td data-label="Peminat / Lulus" class="tabular">
                {{ item.totalPeminat ?? 0 }} peminat · <strong>{{ item.terisiLulus ?? 0 }} lulus</strong>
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
      :title="editingId ? 'Ubah Jurusan SMK' : 'Tambah Jurusan SMK'"
      @close="modalOpen = false"
    >
      <form class="form-stack" @submit.prevent="handleSave">
        <div class="form-grid">
          <div class="field">
            <label for="prodi-kode">Kode Jurusan</label>
            <input
              id="prodi-kode"
              v-model="form.kodeProdi"
              type="text"
              class="field-control mono"
              required
            />
          </div>
          <div class="field">
            <span class="field-label">Program</span>
            <div class="radio-group mt-1">
              <label v-for="j in ['SMK', 'SMK-PK']" :key="j" class="radio-pill">
                <input v-model="form.jenjang" type="radio" name="jenjang" :value="j" />
                <span>{{ j }}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="field">
          <label for="prodi-nama">Nama Jurusan / Konsentrasi Keahlian</label>
          <input
            id="prodi-nama"
            v-model="form.namaProdi"
            type="text"
            class="field-control"
            required
          />
        </div>

        <div class="field">
          <label for="prodi-fakultas">Bidang Keahlian</label>
          <input
            id="prodi-fakultas"
            v-model="form.fakultas"
            type="text"
            class="field-control"
            required
          />
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="prodi-kuota">Kuota Penerimaan</label>
            <input
              id="prodi-kuota"
              v-model.number="form.kuota"
              type="number"
              min="1"
              class="field-control tabular"
              required
            />
          </div>
          <div class="field">
            <span class="field-label">Status Jurusan</span>
            <label class="radio-pill mt-1">
              <input v-model="form.isAktif" type="checkbox" />
              <span>Aktif Dibuka</span>
            </label>
          </div>
        </div>

        <div class="field">
          <label for="prodi-desc">Deskripsi Lengkap Jurusan</label>
          <textarea
            id="prodi-desc"
            v-model="form.deskripsi"
            class="field-control"
            placeholder="Profil kompetensi, proyek kejuruan, dan prospek lulusan..."
          ></textarea>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="prodi-foto">URL Foto Jurusan</label>
            <input
              id="prodi-foto"
              v-model="form.fotoUrl"
              type="text"
              class="field-control"
              placeholder="/media/jurusan/pplg.png"
            />
          </div>
          <div class="field">
            <label for="prodi-video">URL Video Profil (MP4 / Embed YouTube)</label>
            <input
              id="prodi-video"
              v-model="form.videoUrl"
              type="text"
              class="field-control"
              placeholder="/media/video/pplg.mp4 atau https://youtu.be/..."
            />
          </div>
        </div>

        <div class="field rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3">
          <label for="prodi-video-file" class="flex items-center gap-1.5 text-sm font-semibold">
            <Upload :size="15" aria-hidden="true" />
            Upload File Video Profil (MP4 / WEBM / OGG / MOV · maks 50 MB)
          </label>
          <input
            id="prodi-video-file"
            type="file"
            accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov"
            class="field-control mt-1"
            :disabled="isUploadingVideo"
            @change="handleVideoFileChange"
          />
          <p v-if="isUploadingVideo" class="text-xs text-[var(--brand-primary)] font-semibold mt-1">
            Mengunggah video ke server...
          </p>
          <p v-else-if="uploadedVideoName" class="text-xs text-emerald-700 font-semibold mt-1">
            Terunggah: {{ uploadedVideoName }} → <span class="mono">{{ form.videoUrl }}</span>
          </p>
          <div
            v-if="form.videoUrl && !form.videoUrl.includes('youtu') && !form.videoUrl.includes('vimeo')"
            class="mt-2"
          >
            <p class="text-xs text-muted flex items-center gap-1 mb-1">
              <Film :size="13" aria-hidden="true" />
              Pratinjau Video Profil:
            </p>
            <video
              :key="form.videoUrl"
              :src="form.videoUrl"
              controls
              preload="metadata"
              class="aspect-video w-full max-w-sm rounded-lg border border-[var(--border-color)] bg-black"
            ></video>
          </div>
        </div>

        <div class="field">
          <label for="prodi-keywords">Kata Kunci Minat (untuk Rekomendasi AI)</label>
          <input
            id="prodi-keywords"
            v-model="form.kataKunciMinat"
            type="text"
            class="field-control"
            placeholder="teknologi, pemrograman, web, desain, multimedia"
          />
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="modalOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary" :disabled="isSaving || isUploadingVideo">
            {{ isSaving ? 'Menyimpan...' : 'Simpan Jurusan' }}
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="Boolean(deleteTarget)"
      title="Hapus Jurusan SMK"
      @close="deleteTarget = null"
    >
      <p>
        Yakin ingin menghapus jurusan <strong>{{ deleteTarget?.namaProdi }}</strong>?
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
