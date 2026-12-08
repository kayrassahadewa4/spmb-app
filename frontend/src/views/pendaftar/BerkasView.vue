<script setup lang="ts">
import {
  AlertCircle,
  Eye,
  FileCheck,
  Send,
  Upload,
} from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, berkasApi, pendaftaranApi } from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type { BerkasPendaftar, JenisBerkasMeta, Pendaftaran } from '../../types/spmb';
import {
  formatTanggal,
  formatUkuranKb,
  validateFileAgainstRequirement,
} from '../../utils/formatters';

interface StagedItem {
  file: File;
  previewUrl: string;
  isPdf: boolean;
}

const toastStore = useToastStore();

const loading = ref(true);
const jenisList = ref<JenisBerkasMeta[]>([]);
const registrations = ref<Pendaftaran[]>([]);
const selectedRegId = ref<number | null>(null);
const stagedFiles = reactive<Record<string, StagedItem>>({});
const fileErrors = reactive<Record<string, string>>({});
const isSubmittingBatch = ref(false);
const previewDoc = ref<{ title: string; url: string; isPdf?: boolean } | null>(null);

const activeReg = computed(
  () => registrations.value.find((r) => r.id === selectedRegId.value) ?? null,
);

const berkasMap = computed(() => {
  const map = new Map<string, BerkasPendaftar>();
  for (const item of activeReg.value?.berkas ?? []) {
    map.set(item.jenisBerkas, item);
  }
  return map;
});

const canModifyDocs = computed(() => {
  const st = activeReg.value?.statusPendaftaran;
  return st !== 'TERVERIFIKASI';
});

const stagedCount = computed(() => Object.keys(stagedFiles).length);

const allWajibReady = computed(() => {
  const wajibItems = jenisList.value.filter((item) => item.wajib);
  if (wajibItems.length === 0) return false;
  return wajibItems.every((item) => {
    if (stagedFiles[item.kode]) return true;
    const uploaded = berkasMap.value.get(item.kode);
    return Boolean(uploaded && uploaded.statusValidasi !== 'DITOLAK');
  });
});

const canClickSubmit = computed(() => {
  if (!canModifyDocs.value || isSubmittingBatch.value) return false;
  return allWajibReady.value && stagedCount.value > 0;
});

function clearStagedItem(kode: string) {
  const existing = stagedFiles[kode];
  if (existing?.previewUrl) {
    URL.revokeObjectURL(existing.previewUrl);
  }
  delete stagedFiles[kode];
}

onBeforeUnmount(() => {
  for (const kode of Object.keys(stagedFiles)) {
    clearStagedItem(kode);
  }
});

async function loadData() {
  loading.value = true;
  try {
    const [jenis, regs] = await Promise.all([
      berkasApi.getJenis(),
      pendaftaranApi.listMine(),
    ]);
    jenisList.value = jenis;
    registrations.value = regs;
    if (!selectedRegId.value && regs.length > 0) {
      selectedRegId.value = regs[0].id;
    }
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat daftar berkas.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);

function handleFileSelect(meta: JenisBerkasMeta, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  delete fileErrors[meta.kode];
  if (!file) return;

  const invalidReason = validateFileAgainstRequirement(
    file,
    meta.formatDiizinkan,
    meta.ukuranMaksimalKb,
  );
  if (invalidReason) {
    clearStagedItem(meta.kode);
    fileErrors[meta.kode] = invalidReason;
    toastStore.show(invalidReason, 'error');
    input.value = '';
    return;
  }

  clearStagedItem(meta.kode);
  stagedFiles[meta.kode] = {
    file,
    previewUrl: URL.createObjectURL(file),
    isPdf: file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'),
  };
  input.value = '';
}

async function handleSubmitAllStaged() {
  if (!activeReg.value || !canClickSubmit.value) return;

  isSubmittingBatch.value = true;
  try {
    const entries = Object.entries(stagedFiles);
    for (const [kode, item] of entries) {
      await berkasApi.upload(activeReg.value.id, kode, item.file);
      clearStagedItem(kode);
    }

    toastStore.show(
      `${entries.length} berkas berhasil dikirim via FormData ke server.`,
      'success',
    );
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengunggah berkas ke server.',
      'error',
    );
  } finally {
    isSubmittingBatch.value = false;
  }
}

function isPdfUrl(url: string): boolean {
  return url.toLowerCase().endsWith('.pdf');
}
</script>

<template>
  <AppLayout>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>Unggah Berkas Persyaratan</h1>
        <p class="text-muted">
          Pilih dokumen sesuai syarat masing-masing berkas, tinjau pratinjau file, lalu klik tombol
          <strong>Kirim Berkas</strong> setelah seluruh dokumen wajib terpenuhi.
        </p>
      </div>
      <router-link to="/pendaftar/pembayaran" class="btn btn-secondary btn-sm">
        Lanjut ke Halaman Checkout
      </router-link>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat daftar persyaratan dari server...</p>

    <div v-else-if="registrations.length === 0" class="callout callout-warn mt-4">
      <AlertCircle :size="20" aria-hidden="true" />
      <div>
        <strong>Belum Ada Pendaftaran</strong>
        <p class="mt-1">Pilih jurusan terlebih dahulu pada halaman Jurusan atau Pendaftaran sebelum mengunggah berkas.</p>
        <router-link to="/jurusan" class="btn btn-primary btn-sm mt-2">
          Pilih Jurusan SMK
        </router-link>
      </div>
    </div>

    <template v-else-if="activeReg">
      <div class="card mt-6 flex flex-wrap items-center justify-between gap-4 border-t-4 border-[var(--brand-primary)]">
        <div class="flex flex-wrap items-center gap-3">
          <div>
            <span class="text-xs font-bold uppercase tracking-wider text-muted block">Nomor Pendaftaran</span>
            <strong class="mono text-lg text-[var(--brand-primary)]">{{ activeReg.noPendaftaran }}</strong>
          </div>
          <StatusBadge :status="activeReg.statusPendaftaran" kind="pendaftaran" />
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <span class="text-xs text-muted">
            {{
              allWajibReady
                ? 'Semua berkas wajib siap.'
                : 'Lengkapi seluruh berkas Wajib untuk mengaktifkan tombol Kirim.'
            }}
          </span>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!canClickSubmit"
            @click="handleSubmitAllStaged"
          >
            <Send :size="16" aria-hidden="true" />
            <span>
              {{
                isSubmittingBatch
                  ? 'Mengirim Berkas...'
                  : stagedCount > 0
                    ? `Kirim Berkas (${stagedCount} file)`
                    : 'Kirim Berkas Wajib'
              }}
            </span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 mt-6">
        <article
          v-for="meta in jenisList"
          :key="meta.kode"
          class="card flex flex-col justify-between gap-4"
        >
          <div>
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-base font-bold">{{ meta.nama }}</h2>
                  <span
                    class="rounded px-2 py-0.5 text-xs font-bold"
                    :class="
                      meta.wajib
                        ? 'bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                        : 'bg-[var(--bg-subtle)] text-muted'
                    "
                  >
                    {{ meta.wajib ? 'Wajib' : 'Opsional' }}
                  </span>
                </div>
                <p class="text-sm text-muted mt-1">{{ meta.deskripsi || meta.keterangan }}</p>
                <div class="mt-2 flex flex-wrap gap-2 text-xs">
                  <span class="mono rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-semibold text-muted border border-[var(--border-color)]">
                    Format: {{ meta.formatDiizinkan.toUpperCase() }}
                  </span>
                  <span class="mono rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-semibold text-muted border border-[var(--border-color)]">
                    Maks: {{ formatUkuranKb(meta.ukuranMaksimalKb) }}
                  </span>
                </div>
              </div>

              <StatusBadge
                v-if="berkasMap.get(meta.kode)"
                :status="berkasMap.get(meta.kode)!.statusValidasi"
                kind="berkas"
              />
              <span
                v-else-if="stagedFiles[meta.kode]"
                class="rounded-full bg-[var(--brand-primary-soft)] px-2.5 py-1 text-xs font-bold text-[var(--brand-primary)] shrink-0"
              >
                Siap Dikirim
              </span>
              <span
                v-else
                class="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-muted shrink-0"
              >
                Belum Diunggah
              </span>
            </div>

            <!-- Pesan penolakan berkas -->
            <div
              v-if="berkasMap.get(meta.kode)?.statusValidasi === 'DITOLAK'"
              class="callout callout-danger mt-3 text-sm"
              role="alert"
            >
              <AlertCircle :size="17" aria-hidden="true" />
              <div>
                <strong>Alasan Penolakan:</strong>
                {{ berkasMap.get(meta.kode)?.keteranganTolak }}
              </div>
            </div>

            <!-- Pesan kesalahan validasi klien -->
            <div
              v-if="fileErrors[meta.kode]"
              class="callout callout-danger mt-3 text-sm"
              role="alert"
            >
              <AlertCircle :size="17" aria-hidden="true" />
              <span>{{ fileErrors[meta.kode] }}</span>
            </div>

            <!-- Pratinjau file lokal sebelum kirim -->
            <div
              v-if="stagedFiles[meta.kode]"
              class="mt-3 rounded-xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary-soft)]/35 p-3"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <p class="truncate text-xs font-bold text-[var(--brand-primary)]">
                    File Terpilih: {{ stagedFiles[meta.kode].file.name }}
                  </p>
                  <p class="text-xs text-muted tabular">
                    {{ Math.round(stagedFiles[meta.kode].file.size / 1024) }} KB · Belum dikirim ke server
                  </p>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click="
                    previewDoc = {
                      title: `Pratinjau Lokal — ${meta.nama}`,
                      url: stagedFiles[meta.kode].previewUrl,
                      isPdf: stagedFiles[meta.kode].isPdf,
                    }
                  "
                >
                  <Eye :size="14" aria-hidden="true" />
                  Pratinjau
                </button>
              </div>
              <img
                v-if="!stagedFiles[meta.kode].isPdf"
                :src="stagedFiles[meta.kode].previewUrl"
                :alt="`Pratinjau gambar lokal ${meta.nama}`"
                class="mt-2 h-28 w-full rounded-lg border border-[var(--border-color)] object-cover"
              />
            </div>
          </div>

          <div class="doc-footer">
            <div v-if="berkasMap.get(meta.kode)" class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                @click="
                  previewDoc = {
                    title: meta.nama,
                    url: berkasMap.get(meta.kode)!.filePath,
                    isPdf: isPdfUrl(berkasMap.get(meta.kode)!.filePath),
                  }
                "
              >
                <Eye :size="15" aria-hidden="true" />
                Lihat Terunggah
              </button>
              <span class="text-xs text-muted">
                {{ formatTanggal(berkasMap.get(meta.kode)!.uploadedAt, true) }}
              </span>
            </div>

            <div v-if="canModifyDocs" class="upload-box">
              <input
                :id="`file-${meta.kode}`"
                type="file"
                class="sr-only"
                :accept="meta.formatDiizinkan.split(',').map((f) => `.${f.trim()}`).join(',')"
                :disabled="isSubmittingBatch"
                @change="handleFileSelect(meta, $event)"
              />
              <label
                :for="`file-${meta.kode}`"
                class="btn btn-sm upload-btn"
                :class="
                  berkasMap.get(meta.kode)?.statusValidasi === 'DITOLAK'
                    ? 'btn-danger'
                    : 'btn-primary'
                "
              >
                <FileCheck v-if="stagedFiles[meta.kode]" :size="15" aria-hidden="true" />
                <Upload v-else :size="15" aria-hidden="true" />
                <span>
                  {{
                    stagedFiles[meta.kode]
                      ? 'Ganti File Terpilih'
                      : berkasMap.get(meta.kode)?.statusValidasi === 'DITOLAK'
                        ? 'Unggah Ulang'
                        : berkasMap.get(meta.kode)
                          ? 'Ganti File'
                          : 'Pilih File'
                  }}
                </span>
              </label>
            </div>
          </div>
        </article>
      </div>
    </template>

    <BaseDialog
      :open="Boolean(previewDoc)"
      :title="`Pratinjau: ${previewDoc?.title || ''}`"
      wide
      @close="previewDoc = null"
    >
      <div v-if="previewDoc" class="preview-frame">
        <iframe
          v-if="previewDoc.isPdf ?? isPdfUrl(previewDoc.url)"
          :src="previewDoc.url"
          :title="`Dokumen PDF ${previewDoc.title}`"
          class="doc-iframe"
        ></iframe>
        <img
          v-else
          :src="previewDoc.url"
          :alt="`Pratinjau ${previewDoc.title}`"
          class="doc-image"
        />
      </div>
      <template #footer>
        <a
          v-if="previewDoc && !previewDoc.url.startsWith('blob:')"
          :href="previewDoc.url"
          target="_blank"
          rel="noopener"
          class="btn btn-secondary"
        >
          Buka di Tab Baru
        </a>
        <button type="button" class="btn btn-primary" @click="previewDoc = null">Tutup</button>
      </template>
    </BaseDialog>
  </AppLayout>
</template>

<style scoped>
.doc-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block-start: 0.85rem;
  border-block-start: 1px solid var(--border-color);
}

.upload-box {
  position: relative;
}

.upload-btn {
  cursor: pointer;
}

.upload-box:has(input:focus-visible) .upload-btn {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}

.preview-frame {
  display: flex;
  justify-content: center;
  background-color: var(--bg-subtle);
  border-radius: var(--radius-md);
  padding: 0.75rem;
}

.doc-image {
  max-block-size: 65dvh;
  object-fit: contain;
  border-radius: var(--radius-sm);
}

.doc-iframe {
  inline-size: 100%;
  block-size: 65dvh;
  border: 0;
  border-radius: var(--radius-sm);
}
</style>
