<script setup lang="ts">
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  FileCheck2,
  Printer,
  Upload,
  UserX,
} from 'lucide-vue-next';
import { computed, nextTick, onMounted, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import SchoolLogo from '../../components/SchoolLogo.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, pendaftaranApi } from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { useToastStore } from '../../stores/toast';
import type { Pendaftaran } from '../../types/spmb';
import { formatTanggal, validateUploadFile } from '../../utils/formatters';

const authStore = useAuthStore();
const toastStore = useToastStore();
const loading = ref(true);
const registrations = ref<Pendaftaran[]>([]);
const selectedId = ref<number | null>(null);
const printMode = ref<'kartu' | 'surat' | null>(null);

const selectedFile = ref<File | null>(null);
const daftarUlangNote = ref('');
const isSubmittingDaftarUlang = ref(false);
const withdrawDialogOpen = ref(false);
const withdrawReason = ref('');
const previewProofUrl = ref<string | null>(null);

const activeReg = computed(
  () => registrations.value.find((r) => r.id === selectedId.value) ?? null,
);

const studentProfile = computed(
  () => activeReg.value?.pendaftar ?? authStore.user?.pendaftar ?? null,
);

const pasFotoUrl = computed(() => {
  const foto = activeReg.value?.berkas?.find((b) => b.jenisBerkas === 'PAS_FOTO');
  return foto?.filePath || null;
});

const isPaymentSuccess = computed(
  () =>
    activeReg.value?.pembayaran?.some((p) => p.statusBayar === 'LUNAS') ?? false,
);

async function loadRegistrations(silent = false) {
  if (!silent) loading.value = true;
  try {
    const list = await pendaftaranApi.listMine();
    registrations.value = list;
    if (list.length > 0 && !selectedId.value) {
      selectedId.value = list[0].id;
    }
    if (activeReg.value?.catatanDaftarUlang && !daftarUlangNote.value) {
      daftarUlangNote.value = activeReg.value.catatanDaftarUlang;
    }
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat kartu peserta dan hasil seleksi.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(() => loadRegistrations());

async function triggerPrint(mode: 'kartu' | 'surat') {
  printMode.value = mode;
  await nextTick();
  const cleanup = () => {
    printMode.value = null;
  };
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
}

function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) {
    selectedFile.value = null;
    return;
  }
  const err = validateUploadFile(file);
  if (err) {
    toastStore.show(err, 'error');
    input.value = '';
    selectedFile.value = null;
    return;
  }
  selectedFile.value = file;
}

async function handleSubmitDaftarUlang() {
  if (!activeReg.value) return;
  isSubmittingDaftarUlang.value = true;
  try {
    await pendaftaranApi.submitDaftarUlang(activeReg.value.id, {
      aksi: 'KONFIRMASI',
      catatan: daftarUlangNote.value || undefined,
      file: selectedFile.value || undefined,
    });
    selectedFile.value = null;
    toastStore.show(
      'Konfirmasi daftar ulang berhasil dikirim. Panitia akan segera melakukan verifikasi.',
      'success',
    );
    await loadRegistrations(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengirim konfirmasi daftar ulang.',
      'error',
    );
  } finally {
    isSubmittingDaftarUlang.value = false;
  }
}

async function handleWithdraw() {
  if (!activeReg.value) return;
  isSubmittingDaftarUlang.value = true;
  try {
    await pendaftaranApi.submitDaftarUlang(activeReg.value.id, {
      aksi: 'MUNDUR',
      catatan: withdrawReason.value || undefined,
    });
    withdrawDialogOpen.value = false;
    withdrawReason.value = '';
    toastStore.show('Konfirmasi pengunduran diri berhasil dicatat.', 'info');
    await loadRegistrations(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memproses pengunduran diri.',
      'error',
    );
  } finally {
    isSubmittingDaftarUlang.value = false;
  }
}
</script>

<template>
  <AppLayout>
    <div class="page-head no-print">
      <div>
        <h1>Kartu Peserta &amp; Pengumuman Seleksi</h1>
        <p class="text-muted">
          Cetak kartu peserta, lihat rincian nilai, unduh surat keterangan diterima, dan konfirmasi daftar ulang.
        </p>
      </div>
      <div v-if="activeReg && isPaymentSuccess" class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" @click="triggerPrint('kartu')">
          <Printer :size="17" aria-hidden="true" />
          Cetak Kartu Peserta
        </button>
        <button
          v-if="activeReg.statusKelulusan === 'LULUS'"
          type="button"
          class="btn btn-primary"
          @click="triggerPrint('surat')"
        >
          <Printer :size="17" aria-hidden="true" />
          Cetak Surat Diterima
        </button>
      </div>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat hasil seleksi...</p>

    <div v-else-if="!activeReg" class="callout callout-warn mt-4">
      <AlertCircle :size="20" aria-hidden="true" />
      <span>Anda belum memiliki data pendaftaran aktif.</span>
    </div>

    <template v-else>
      <div v-if="registrations.length > 1" class="card mt-4 no-print">
        <div class="field">
          <label for="hasil-reg-select">Pilih Nomor Pendaftaran</label>
          <select id="hasil-reg-select" v-model="selectedId" class="field-control">
            <option v-for="r in registrations" :key="r.id" :value="r.id">
              {{ r.noPendaftaran }} — {{ r.prodi?.namaProdi }}
            </option>
          </select>
        </div>
      </div>

      <!-- Kartu Tanda Peserta (Hanya tampil setelah pembayaran Sukses / LUNAS) -->
      <section
        v-if="!isPaymentSuccess"
        class="callout callout-warn mt-6 no-print"
        role="status"
      >
        <AlertCircle :size="20" aria-hidden="true" />
        <div>
          <strong>Kartu Tanda Peserta Belum Tersedia</strong>
          <p class="mt-1">
            Kartu peserta resmi baru akan diterbitkan dan ditampilkan setelah verifikasi berkas selesai
            serta pembayaran biaya pendaftaran berstatus <strong>Sukses (Lunas)</strong>.
          </p>
          <router-link to="/pendaftar/pembayaran" class="btn btn-primary btn-sm mt-3">
            Buka Halaman Checkout &amp; Pembayaran
          </router-link>
        </div>
      </section>

      <section
        v-else
        class="card participant-card mt-6"
        :class="{ 'no-print': printMode === 'surat' }"
        aria-label="Kartu Tanda Peserta Seleksi"
      >
        <div class="kartu-header">
          <div class="flex items-center gap-3">
            <SchoolLogo :size="46" />
            <div>
              <h2>KARTU TANDA PESERTA SELEKSI</h2>
              <p class="text-sm text-muted">
                SPMB SMK Tunas Media · Tahun Ajaran {{ activeReg.jalur?.tahunAkademik }}
              </p>
            </div>
          </div>
          <StatusBadge :status="activeReg.statusPendaftaran" kind="pendaftaran" />
        </div>

        <div class="kartu-body mt-4">
          <div class="kartu-photo">
            <img
              v-if="pasFotoUrl"
              :src="pasFotoUrl"
              alt="Pas foto peserta"
              class="foto-img"
            />
            <div v-else class="foto-placeholder text-xs text-muted">Pas Foto 3x4</div>
          </div>

          <dl class="kartu-details">
            <div>
              <dt>Nomor Pendaftaran</dt>
              <dd class="mono font-bold">{{ activeReg.noPendaftaran }}</dd>
            </div>
            <div>
              <dt>Nama Lengkap</dt>
              <dd class="font-bold">{{ studentProfile?.namaLengkap }}</dd>
            </div>
            <div>
              <dt>NIK / NISN</dt>
              <dd class="mono">
                {{ studentProfile?.nik }} / {{ studentProfile?.nisn }}
              </dd>
            </div>
            <div>
              <dt>Asal Sekolah</dt>
              <dd>{{ studentProfile?.asalSekolah }} ({{ studentProfile?.jurusanSekolah }})</dd>
            </div>
            <div>
              <dt>Jalur Seleksi</dt>
              <dd>{{ activeReg.jalur?.namaJalur }}</dd>
            </div>
            <div>
              <dt>Jurusan Pilihan</dt>
              <dd class="font-bold">
                <template v-if="activeReg.detailPendaftarans?.length">
                  {{
                    activeReg.detailPendaftarans
                      .map((d) => `${d.pilihanKe}. ${d.prodi?.namaProdi}`)
                      .join(' · ')
                  }}
                </template>
                <template v-else>
                  {{ activeReg.prodi?.namaProdi }} — {{ activeReg.prodi?.fakultas }}
                </template>
              </dd>
            </div>
            <div>
              <dt>Status Pembayaran</dt>
              <dd class="font-bold text-emerald-700">Sukses (Lunas)</dd>
            </div>
            <div>
              <dt>Tanggal Daftar</dt>
              <dd>{{ formatTanggal(activeReg.tanggalDaftar, true) }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- Surat Keterangan Diterima Resmi (khusus LULUS) -->
      <section
        v-if="activeReg.statusKelulusan === 'LULUS'"
        class="card acceptance-card mt-6"
        :class="{ 'no-print': printMode === 'kartu' }"
        aria-label="Surat Keterangan Diterima SPMB"
      >
        <div class="skl-header">
          <div class="flex items-center gap-3">
            <SchoolLogo :size="52" />
            <div>
              <strong class="skl-school">SMK TUNAS MEDIA</strong>
              <p class="text-sm text-muted">
                Panitia Sistem Penerimaan Murid Baru · Tahun Ajaran {{ activeReg.jalur?.tahunAkademik }}
              </p>
            </div>
          </div>
          <span class="skl-seal mono">DINYATAKAN DITERIMA</span>
        </div>

        <div class="skl-title-block mt-4">
          <h2>SURAT KETERANGAN HASIL SELEKSI PENERIMAAN MURID BARU</h2>
          <p class="mono text-xs text-muted mt-1">
            Nomor Referensi: SKL/{{ activeReg.noPendaftaran }}
          </p>
        </div>

        <p class="mt-4 text-sm">
          Berdasarkan hasil verifikasi administrasi serta rekapitulasi nilai seleksi (Rapor SMP/MTs, Tes Potensi CBT, dan Wawancara Kejuruan), Panitia SPMB SMK Tunas Media menyatakan bahwa calon murid berikut:
        </p>

        <dl class="kartu-details mt-4">
          <div>
            <dt>Nomor Pendaftaran</dt>
            <dd class="mono font-bold">{{ activeReg.noPendaftaran }}</dd>
          </div>
          <div>
            <dt>Nama Lengkap</dt>
            <dd class="font-bold">{{ studentProfile?.namaLengkap }}</dd>
          </div>
          <div>
            <dt>NIK / NISN</dt>
            <dd class="mono">{{ studentProfile?.nik }} / {{ studentProfile?.nisn }}</dd>
          </div>
          <div>
            <dt>Asal Sekolah</dt>
            <dd>{{ studentProfile?.asalSekolah }}</dd>
          </div>
          <div>
            <dt>Konsentrasi Keahlian Diterima</dt>
            <dd class="font-bold">{{ activeReg.prodi?.namaProdi }} ({{ activeReg.prodi?.kodeProdi }})</dd>
          </div>
          <div>
            <dt>Jalur Seleksi</dt>
            <dd>{{ activeReg.jalur?.namaJalur }}</dd>
          </div>
          <div v-if="activeReg.nilaiSeleksi">
            <dt>Nilai Akhir Seleksi</dt>
            <dd class="font-bold tabular">{{ activeReg.nilaiSeleksi.nilaiAkhir }}</dd>
          </div>
          <div>
            <dt>Status Daftar Ulang</dt>
            <dd>
              <StatusBadge :status="activeReg.statusDaftarUlang" kind="daftarUlang" />
            </dd>
          </div>
        </dl>

        <div class="skl-footer mt-5">
          <p class="text-xs text-muted">
            Surat keterangan ini sah diterbitkan secara elektronik melalui Portal SPMB SMK Tunas Media.
            Harap selesaikan konfirmasi daftar ulang sesuai jadwal panitia sekolah.
          </p>
          <div class="skl-sign">
            <span class="text-xs text-muted">Ditetapkan di Sekolah,</span>
            <strong class="text-sm">Ketua Panitia SPMB</strong>
          </div>
        </div>
      </section>

      <!-- Tahap Daftar Ulang (Khusus LULUS) -->
      <section
        v-if="activeReg.statusKelulusan === 'LULUS'"
        class="card mt-6 no-print"
        aria-label="Konfirmasi Daftar Ulang"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <FileCheck2 :size="20" aria-hidden="true" />
            <h2>Tahap Daftar Ulang Peserta Diterima</h2>
          </div>
          <StatusBadge :status="activeReg.statusDaftarUlang" kind="daftarUlang" />
        </div>

        <div
          v-if="activeReg.statusDaftarUlang === 'TERKONFIRMASI'"
          class="callout callout-success mt-4 text-sm"
        >
          <CheckCircle2 :size="18" aria-hidden="true" />
          <div>
            <strong>Daftar Ulang Telah Terkonfirmasi Resmi!</strong>
            <p class="mt-1">
              Dikonfirmasi pada {{ formatTanggal(activeReg.tanggalDaftarUlang, true) }}.
              <span v-if="activeReg.catatanDaftarUlang">
                Catatan: {{ activeReg.catatanDaftarUlang }}
              </span>
            </p>
          </div>
        </div>

        <div
          v-else-if="activeReg.statusDaftarUlang === 'MENGUNDURKAN_DIRI'"
          class="callout callout-danger mt-4 text-sm"
        >
          <AlertCircle :size="18" aria-hidden="true" />
          <div>
            <strong>Anda Telah Mengundurkan Diri</strong>
            <p class="mt-1">
              {{ activeReg.catatanDaftarUlang || 'Kursi Anda telah dilepas kembali ke kuota jurusan.' }}
            </p>
          </div>
        </div>

        <template v-else>
          <p class="text-sm text-muted mt-3">
            Silakan unggah dokumen daftar ulang (Surat Pernyataan Orang Tua/Siswa atau bukti daftar ulang resmi) untuk mengunci kursi jurusan
            <strong>{{ activeReg.prodi?.namaProdi }}</strong>.
          </p>

          <p
            v-if="activeReg.catatanDaftarUlang && activeReg.statusDaftarUlang === 'BELUM_DAFTAR_ULANG'"
            class="callout callout-warn mt-3 text-sm"
          >
            <strong>Catatan Panitia:</strong> {{ activeReg.catatanDaftarUlang }}
          </p>

          <div
            v-if="activeReg.buktiDaftarUlangPath"
            class="card-muted mt-3 flex flex-wrap items-center justify-between gap-2"
          >
            <span class="text-sm">
              Berkas daftar ulang sudah diunggah
              <template v-if="activeReg.tanggalDaftarUlang">
                pada {{ formatTanggal(activeReg.tanggalDaftarUlang, true) }}
              </template>.
            </span>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              @click="previewProofUrl = activeReg.buktiDaftarUlangPath || null"
            >
              <Eye :size="15" aria-hidden="true" />
              Lihat Berkas
            </button>
          </div>

          <form class="form-stack mt-4" @submit.prevent="handleSubmitDaftarUlang">
            <div class="field">
              <label for="du-file">Unggah Bukti / Surat Pernyataan Daftar Ulang (PDF/JPG/PNG, maks 5 MB)</label>
              <div class="flex flex-wrap items-center gap-3 mt-1">
                <input
                  id="du-file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  class="field-control"
                  @change="handleFileChange"
                />
              </div>
            </div>

            <div class="field">
              <label for="du-note">Catatan / Ukuran Seragam (Opsional)</label>
              <input
                id="du-note"
                v-model="daftarUlangNote"
                type="text"
                class="field-control"
                placeholder="Contoh: Ukuran seragam L, wali siap hadir orientasi"
              />
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                class="btn btn-danger btn-sm"
                :disabled="isSubmittingDaftarUlang"
                @click="withdrawDialogOpen = true"
              >
                <UserX :size="15" aria-hidden="true" />
                Mengundurkan Diri
              </button>

              <button
                type="submit"
                class="btn btn-primary"
                :disabled="isSubmittingDaftarUlang"
              >
                <Upload :size="16" aria-hidden="true" />
                {{
                  isSubmittingDaftarUlang
                    ? 'Mengirim...'
                    : activeReg.statusDaftarUlang === 'MENUNGGU_VERIFIKASI'
                      ? 'Perbarui Berkas Daftar Ulang'
                      : 'Kirim Konfirmasi Daftar Ulang'
                }}
              </button>
            </div>
          </form>
        </template>
      </section>

      <div
        v-else-if="activeReg.statusKelulusan === 'CADANGAN'"
        class="callout callout-info mt-6 no-print text-sm"
      >
        <AlertCircle :size="18" aria-hidden="true" />
        <span>
          Status Anda saat ini adalah <strong>CADANGAN</strong> pada jurusan
          <strong>{{ activeReg.prodi?.namaProdi }}</strong>. Jika terdapat peserta lulus yang mengundurkan diri atau sisa kuota dibuka, panitia dapat mempromosikan peringkat cadangan tertinggi.
        </span>
      </div>

      <!-- Nilai & Pengumuman Kelulusan -->
      <section
        class="card mt-6"
        :class="{ 'no-print': printMode !== null }"
        aria-label="Hasil Penilaian dan Pengumuman Kelulusan"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <Award :size="20" aria-hidden="true" />
            <h2>Pengumuman Kelulusan &amp; Rincian Nilai</h2>
          </div>
          <StatusBadge :status="activeReg.statusKelulusan" kind="kelulusan" />
        </div>

        <p v-if="activeReg.catatanVerifikator" class="callout callout-info mt-4 text-sm">
          <strong>Catatan Panitia / Verifikator:</strong> {{ activeReg.catatanVerifikator }}
        </p>

        <div v-if="activeReg.nilaiSeleksi" class="nilai-grid mt-4">
          <div class="nilai-box">
            <span>Nilai Rapor SMP/MTs (30%)</span>
            <strong class="tabular">{{ activeReg.nilaiSeleksi.nilaiRapor }}</strong>
          </div>
          <div class="nilai-box">
            <span>Tes Potensi &amp; CBT (45%)</span>
            <strong class="tabular">{{ activeReg.nilaiSeleksi.nilaiUjianCbt }}</strong>
          </div>
          <div class="nilai-box">
            <span>Wawancara Kejuruan (25%)</span>
            <strong class="tabular">{{ activeReg.nilaiSeleksi.nilaiWawancara }}</strong>
          </div>
          <div class="nilai-box nilai-akhir">
            <span>Nilai Akhir Gabungan</span>
            <strong class="tabular">{{ activeReg.nilaiSeleksi.nilaiAkhir }}</strong>
          </div>
        </div>

        <p v-else class="text-muted mt-4">
          Komponen nilai seleksi belum diumumkan oleh panitia penilai sekolah.
        </p>

        <div
          v-if="activeReg.nilaiSeleksi?.catatanPenguji"
          class="card-muted mt-4 text-sm"
        >
          <strong>Catatan Tim Penilai:</strong> {{ activeReg.nilaiSeleksi.catatanPenguji }}
        </div>
      </section>
    </template>

    <BaseDialog
      :open="withdrawDialogOpen"
      title="Konfirmasi Pengunduran Diri"
      @close="withdrawDialogOpen = false"
    >
      <form class="form-stack" @submit.prevent="handleWithdraw">
        <div class="callout callout-danger text-sm">
          <AlertCircle :size="18" aria-hidden="true" />
          <span>
            Jika Anda mengundurkan diri, kursi kelulusan Anda pada jurusan
            <strong>{{ activeReg?.prodi?.namaProdi }}</strong> akan dilepas untuk peserta cadangan.
          </span>
        </div>

        <div class="field">
          <label for="withdraw-reason">Alasan Pengunduran Diri (Opsional)</label>
          <textarea
            id="withdraw-reason"
            v-model="withdrawReason"
            class="field-control"
            placeholder="Contoh: Melanjutkan ke sekolah negeri / pindah domisili"
          ></textarea>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="withdrawDialogOpen = false">
            Batal
          </button>
          <button type="submit" class="btn btn-danger" :disabled="isSubmittingDaftarUlang">
            Ya, Konfirmasi Mengundurkan Diri
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="Boolean(previewProofUrl)"
      title="Pratinjau Berkas Daftar Ulang"
      wide
      @close="previewProofUrl = null"
    >
      <div v-if="previewProofUrl" class="preview-box">
        <iframe
          v-if="previewProofUrl.toLowerCase().endsWith('.pdf')"
          :src="previewProofUrl"
          title="Berkas Daftar Ulang PDF"
          class="preview-iframe"
        ></iframe>
        <img v-else :src="previewProofUrl" alt="Berkas daftar ulang" class="preview-img" />
      </div>
      <template #footer>
        <button type="button" class="btn btn-primary" @click="previewProofUrl = null">
          Tutup
        </button>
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

.participant-card {
  border-block-start: 4px solid var(--brand-primary);
}

.acceptance-card {
  border-block-start: 4px solid var(--status-success-fg);
}

.skl-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-block-end: 1rem;
  border-block-end: 2px solid var(--brand-primary);
}

.skl-school {
  display: block;
  font-size: 1.1rem;
  color: var(--brand-primary);
}

.skl-seal {
  padding: 0.32rem 0.75rem;
  border-radius: var(--radius-sm);
  border: 2px solid var(--status-success-fg);
  color: var(--status-success-fg);
  background-color: var(--status-success-bg);
  font-size: 0.78rem;
  font-weight: 800;
}

.skl-title-block {
  text-align: center;
}

.skl-title-block h2 {
  font-size: 1.08rem;
}

.skl-footer {
  padding-block-start: 1rem;
  border-block-start: 1px dashed var(--border-color);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.skl-sign {
  display: flex;
  flex-direction: column;
  text-align: end;
  min-inline-size: 180px;
}

.kartu-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-block-end: 1rem;
  border-block-end: 2px dashed var(--border-color);
}

.kartu-body {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: 1.5rem;
  align-items: start;
}

.kartu-photo {
  inline-size: 150px;
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  overflow: hidden;
  background-color: var(--bg-subtle);
  display: grid;
  place-items: center;
}

.foto-img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}

.kartu-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.9rem 1.25rem;
  margin: 0;
}

.kartu-details > div {
  min-inline-size: 0;
}

.kartu-details dt {
  font-size: 0.78rem;
  color: var(--text-muted);
  font-weight: 600;
}

.kartu-details dd {
  margin: 0.15rem 0 0;
  font-size: 0.96rem;
  overflow-wrap: anywhere;
}

.font-bold {
  font-weight: 700;
}

.nilai-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 0.9rem;
}

.nilai-box {
  padding: 1rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.nilai-box span {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-weight: 600;
}

.nilai-box strong {
  font-size: 1.5rem;
}

.nilai-akhir {
  background-color: var(--brand-primary-soft);
  border: 1px solid color-mix(in oklab, var(--brand-primary) 35%, transparent);
}

.nilai-akhir strong {
  color: var(--brand-primary);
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

@media (max-width: 640px) {
  .kartu-body {
    grid-template-columns: 1fr;
  }
}
</style>
