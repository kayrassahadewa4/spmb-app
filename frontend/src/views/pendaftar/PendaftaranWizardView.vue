<script setup lang="ts">
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  PlusCircle,
  Send,
  Sparkles,
} from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import {
  ApiError,
  dashboardApi,
  jalurApi,
  pendaftarApi,
  pendaftaranApi,
  prodiApi,
} from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type {
  JalurSeleksi,
  Pendaftaran,
  ProgramStudi,
  RekomendasiPersonalPendaftar,
} from '../../types/spmb';
import { formatRupiah, formatTanggal } from '../../utils/formatters';

const toastStore = useToastStore();

const loading = ref(true);
const hasBiodata = ref(false);
const jalurs = ref<JalurSeleksi[]>([]);
const prodis = ref<ProgramStudi[]>([]);
const myRegistrations = ref<Pendaftaran[]>([]);
const rekomendasiPersonal = ref<RekomendasiPersonalPendaftar | null>(null);

const selectedJalurId = ref<number | null>(null);
const selectedProdi1 = ref<number | null>(null);
const selectedProdi2 = ref<number | null>(null);
const isCreating = ref(false);
const errorMessage = ref('');

const confirmSubmitTarget = ref<Pendaftaran | null>(null);
const isSubmittingFinal = ref(false);

const selectedProdiIds = computed(() => {
  const list: number[] = [];
  if (selectedProdi1.value) list.push(selectedProdi1.value);
  if (selectedProdi2.value && selectedProdi2.value !== selectedProdi1.value) {
    list.push(selectedProdi2.value);
  }
  return list;
});

const estimatedBiaya = computed(() => selectedProdiIds.value.length * 50_000);

async function loadData() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const [profile, jalurList, prodiList, regs, dash] = await Promise.all([
      pendaftarApi.getMine(),
      jalurApi.listActive(),
      prodiApi.listActive(),
      pendaftaranApi.listMine(),
      dashboardApi.getPendaftar().catch(() => null),
    ]);
    hasBiodata.value = Boolean(profile);
    jalurs.value = jalurList;
    prodis.value = prodiList;
    myRegistrations.value = regs;
    rekomendasiPersonal.value = dash?.rekomendasiPersonal ?? null;
    if (!selectedJalurId.value && jalurList.length > 0) {
      selectedJalurId.value = jalurList[0].id;
    }
    if (!selectedProdi1.value && prodiList.length > 0) {
      selectedProdi1.value =
        rekomendasiPersonal.value?.rekomendasiUtama?.[0]?.id ?? prodiList[0].id;
    }
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError ? err.message : 'Gagal memuat data pendaftaran.';
  } finally {
    loading.value = false;
  }
}

function applyRecommendedMajors() {
  const recs = rekomendasiPersonal.value?.rekomendasiUtama ?? [];
  if (recs.length === 0) return;
  selectedProdi1.value = recs[0].id;
  selectedProdi2.value = recs[1] && recs[1].id !== recs[0].id ? recs[1].id : null;
  toastStore.show(
    `Pilihan jurusan diterapkan sesuai rekomendasi personal Anda (${recs.map((r) => r.kodeProdi).join(' & ')}).`,
    'success',
  );
}

onMounted(loadData);

async function handleCreate() {
  if (myRegistrations.value.length > 0) {
    errorMessage.value =
      'Setiap akun pendaftar hanya dapat melakukan pendaftaran satu kali.';
    return;
  }
  if (!selectedJalurId.value || selectedProdiIds.value.length === 0) return;
  if (selectedProdi2.value && selectedProdi2.value === selectedProdi1.value) {
    errorMessage.value = 'Pilihan jurusan 1 dan 2 tidak boleh sama (ganda).';
    return;
  }

  errorMessage.value = '';
  isCreating.value = true;
  try {
    const created = await pendaftaranApi.create({
      jalurId: selectedJalurId.value,
      prodiIds: selectedProdiIds.value,
    });
    toastStore.show(
      `Pendaftaran ${created.noPendaftaran} berhasil dibuat (${selectedProdiIds.value.length} jurusan).`,
      'success',
    );
    await loadData();
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError ? err.message : 'Gagal membuat pengajuan pendaftaran.';
  } finally {
    isCreating.value = false;
  }
}

async function handleChangeProdi(reg: Pendaftaran, firstId: number, secondId: number | null) {
  const nextIds = secondId && secondId !== firstId ? [firstId, secondId] : [firstId];
  try {
    await pendaftaranApi.updateProdi(reg.id, nextIds);
    toastStore.show('Pilihan jurusan SMK berhasil diperbarui.', 'success');
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengubah jurusan tujuan.',
      'error',
    );
  }
}

async function executeSubmitFinal() {
  if (!confirmSubmitTarget.value) return;
  isSubmittingFinal.value = true;
  try {
    await pendaftaranApi.submit(confirmSubmitTarget.value.id);
    toastStore.show(
      'Pendaftaran berhasil dikirim ke panitia untuk verifikasi berkas!',
      'success',
    );
    confirmSubmitTarget.value = null;
    await loadData();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengirim pendaftaran.',
      'error',
    );
    confirmSubmitTarget.value = null;
  } finally {
    isSubmittingFinal.value = false;
  }
}
</script>

<template>
  <AppLayout>
    <div>
      <h1>Pilih Jalur Seleksi &amp; Jurusan SMK</h1>
      <p class="text-muted">
        Pilih jalur masuk dan maksimal 2 jurusan SMK tanpa duplikasi (biaya pendaftaran Rp 50.000 per pilihan jurusan).
      </p>
    </div>

    <div v-if="errorMessage" class="callout callout-danger mt-4" role="alert">
      <AlertCircle :size="18" aria-hidden="true" />
      <span>{{ errorMessage }}</span>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat pilihan jalur dan jurusan SMK...</p>

    <div v-else-if="!hasBiodata && myRegistrations.length === 0" class="callout callout-warn mt-4">
      <AlertCircle :size="20" aria-hidden="true" />
      <div>
        <strong>Biodata Diri Belum Diisi</strong>
        <p class="mt-1">
          Lengkapi biodata lengkap (NIK, NISN, asal sekolah, orang tua) terlebih dahulu sebelum membuat pendaftaran,
          atau pilih langsung melalui halaman Detail Jurusan.
        </p>
        <router-link to="/pendaftar/biodata" class="btn btn-primary btn-sm mt-2">
          Isi Biodata Sekarang
        </router-link>
      </div>
    </div>

    <template v-else>
      <section class="card mt-6" aria-label="Pengajuan Pendaftaran Aktif">
        <h2>Pendaftaran Saya</h2>

        <p v-if="myRegistrations.length === 0" class="text-muted mt-3">
          Belum ada nomor pendaftaran. Gunakan formulir di bawah untuk membuat pendaftaran baru.
        </p>

        <div v-else class="reg-stack mt-4">
          <article v-for="reg in myRegistrations" :key="reg.id" class="card-muted reg-card">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="mono reg-no">{{ reg.noPendaftaran }}</span>
                <p class="text-sm text-muted">
                  {{ reg.jalur?.namaJalur }} · Diajukan {{ formatTanggal(reg.tanggalDaftar) }}
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                <StatusBadge :status="reg.statusPendaftaran" kind="pendaftaran" />
                <StatusBadge :status="reg.statusKelulusan" kind="kelulusan" />
              </div>
            </div>

            <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div class="field">
                <label :for="`prodi-1-${reg.id}`">Pilihan Jurusan 1</label>
                <select
                  :id="`prodi-1-${reg.id}`"
                  :value="reg.detailPendaftarans?.[0]?.prodiId ?? reg.prodiId"
                  class="field-control"
                  :disabled="reg.statusPendaftaran === 'TERVERIFIKASI'"
                  @change="
                    handleChangeProdi(
                      reg,
                      Number(($event.target as HTMLSelectElement).value),
                      reg.detailPendaftarans?.[1]?.prodiId ?? null,
                    )
                  "
                >
                  <option v-for="p in prodis" :key="p.id" :value="p.id">
                    {{ p.namaProdi }} — {{ p.fakultas }}
                  </option>
                </select>
              </div>

              <div class="field">
                <label :for="`prodi-2-${reg.id}`">Pilihan Jurusan 2 (Opsional)</label>
                <select
                  :id="`prodi-2-${reg.id}`"
                  :value="reg.detailPendaftarans?.[1]?.prodiId ?? ''"
                  class="field-control"
                  :disabled="reg.statusPendaftaran === 'TERVERIFIKASI'"
                  @change="
                    handleChangeProdi(
                      reg,
                      reg.detailPendaftarans?.[0]?.prodiId ?? reg.prodiId,
                      ($event.target as HTMLSelectElement).value
                        ? Number(($event.target as HTMLSelectElement).value)
                        : null,
                    )
                  "
                >
                  <option value="">Tidak memilih jurusan ke-2</option>
                  <option
                    v-for="p in prodis"
                    :key="p.id"
                    :value="p.id"
                    :disabled="p.id === (reg.detailPendaftarans?.[0]?.prodiId ?? reg.prodiId)"
                  >
                    {{ p.namaProdi }} — {{ p.fakultas }}
                  </option>
                </select>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-[var(--border-color)]">
              <span class="text-sm text-muted">
                Biaya Pendaftaran:
                <strong class="text-[var(--brand-primary)] tabular">
                  {{ formatRupiah((reg.detailPendaftarans?.length || 1) * 50000) }}
                </strong>
                ({{ reg.detailPendaftarans?.length || 1 }} pilihan jurusan)
              </span>
              <div class="flex flex-wrap gap-2">
                <router-link to="/pendaftar/berkas" class="btn btn-secondary btn-sm">
                  Lengkapi Berkas
                </router-link>
                <router-link to="/pendaftar/pembayaran" class="btn btn-secondary btn-sm">
                  Halaman Checkout
                </router-link>
                <button
                  v-if="reg.statusPendaftaran !== 'TERVERIFIKASI'"
                  type="button"
                  class="btn btn-accent btn-sm"
                  @click="confirmSubmitTarget = reg"
                >
                  <Send :size="15" aria-hidden="true" />
                  Kirim untuk Verifikasi
                </button>
              </div>
            </div>

            <p v-if="reg.catatanVerifikator" class="callout callout-info mt-3 text-sm">
              <strong>Catatan Panitia:</strong> {{ reg.catatanVerifikator }}
            </p>
          </article>
        </div>
      </section>

      <section
        v-if="rekomendasiPersonal"
        class="card mt-6 border-t-4 border-[var(--brand-primary)]"
        aria-label="Rekomendasi Jurusan Personal"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
              <Sparkles :size="14" aria-hidden="true" />
              Rekomendasi Personal &amp; Statistik Minat Pendaftar
            </span>
            <h2 class="mt-1">Jurusan yang Direkomendasikan untuk Profil Anda</h2>
            <p class="text-sm text-muted mt-0.5">
              {{ rekomendasiPersonal.ringkasanProfilMinat }}
            </p>
          </div>
          <button
            v-if="myRegistrations.length === 0"
            type="button"
            class="btn btn-primary btn-sm"
            @click="applyRecommendedMajors"
          >
            <Sparkles :size="15" aria-hidden="true" />
            Terapkan Rekomendasi
          </button>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div
            v-for="(rec, idx) in rekomendasiPersonal.rekomendasiUtama"
            :key="rec.id"
            class="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3.5"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="mono text-xs font-bold text-[var(--brand-primary)]">
                Rekomendasi #{{ idx + 1 }} · {{ rec.kodeProdi }}
              </span>
              <span class="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-bold text-emerald-700 tabular">
                Cocok {{ rec.skorKecocokanPersonal }}%
              </span>
            </div>
            <p class="font-bold text-sm mt-1">{{ rec.namaProdi }}</p>
            <p class="text-xs text-muted mt-1">{{ rec.alasanRekomendasi }}</p>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-[var(--border-color)]">
          <p class="text-xs font-bold uppercase tracking-wide text-muted flex items-center gap-1.5 mb-2">
            <BarChart3 :size="14" aria-hidden="true" />
            Statistik Minat Seluruh Pendaftar ({{ rekomendasiPersonal.statistikMinatPendaftar.totalPilihanTercatat }} total pilihan)
          </p>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div
              v-for="st in rekomendasiPersonal.statistikMinatPendaftar.sebaranJurusan"
              :key="st.id"
              class="rounded-lg border border-[var(--border-color)] bg-white p-2.5 text-xs"
            >
              <div class="flex items-center justify-between gap-1">
                <strong class="mono">{{ st.kodeProdi }}</strong>
                <span class="font-bold text-[var(--brand-primary)] tabular">Minat Anda {{ st.skorMinatPersonal }}%</span>
              </div>
              <p class="text-muted mt-1 tabular">
                {{ st.totalPeminat }} peminat ({{ st.persenMinatPendaftar }}%) · Sisa {{ st.sisaKuota }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        v-if="myRegistrations.length === 0"
        class="card mt-6"
        aria-label="Buat Pengajuan Pendaftaran Baru"
      >
        <h2>Ajukan Pendaftaran Baru (Maksimal 2 Jurusan)</h2>
        <p class="text-sm text-muted mt-1">
          Pilih jalur seleksi dan 1 atau 2 jurusan keahlian SMK tidak ganda (biaya Rp 50.000 per jurusan).
        </p>

        <form class="form-stack mt-4" @submit.prevent="handleCreate">
          <fieldset class="form-section">
            <legend>1. Pilih Jalur Seleksi Aktif</legend>
            <div class="jalur-radio-grid mt-3">
              <label
                v-for="j in jalurs"
                :key="j.id"
                class="jalur-option"
                :class="{ 'is-selected': selectedJalurId === j.id }"
              >
                <input
                  v-model="selectedJalurId"
                  type="radio"
                  name="jalurId"
                  :value="j.id"
                  required
                />
                <div class="jalur-option-body">
                  <div class="flex items-center justify-between gap-2">
                    <strong class="mono text-sm">{{ j.kodeJalur }}</strong>
                    <span class="fee-tag">Rp 50.000/jurusan</span>
                  </div>
                  <p class="font-semibold mt-1">{{ j.namaJalur }}</p>
                  <p class="text-xs text-muted">
                    Buka {{ formatTanggal(j.tanggalBuka) }} – {{ formatTanggal(j.tanggalTutup) }}
                  </p>
                </div>
              </label>
            </div>
          </fieldset>

          <div class="form-grid">
            <div class="field">
              <label for="new-prodi-1">
                2. Pilihan Jurusan 1 (Wajib) <span class="required-mark" aria-hidden="true">*</span>
              </label>
              <select
                id="new-prodi-1"
                v-model="selectedProdi1"
                name="prodiId1"
                class="field-control"
                required
              >
                <option v-for="p in prodis" :key="p.id" :value="p.id">
                  [{{ p.kodeProdi }}] {{ p.namaProdi }} (Sisa {{ p.sisaKuota ?? p.kuota }})
                </option>
              </select>
            </div>

            <div class="field">
              <label for="new-prodi-2">3. Pilihan Jurusan 2 (Opsional)</label>
              <select
                id="new-prodi-2"
                v-model="selectedProdi2"
                name="prodiId2"
                class="field-control"
              >
                <option :value="null">Tidak memilih jurusan kedua</option>
                <option
                  v-for="p in prodis"
                  :key="p.id"
                  :value="p.id"
                  :disabled="p.id === selectedProdi1"
                >
                  [{{ p.kodeProdi }}] {{ p.namaProdi }} (Sisa {{ p.sisaKuota ?? p.kuota }})
                </option>
              </select>
            </div>
          </div>

          <div class="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="text-xs text-muted block">Total Biaya Checkout Pendaftaran</span>
              <strong class="text-lg tabular text-[var(--brand-primary)]">
                {{ formatRupiah(estimatedBiaya) }}
              </strong>
              <span class="text-xs text-muted ml-2">({{ selectedProdiIds.length }} pilihan × Rp 50.000)</span>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="isCreating">
              <PlusCircle :size="18" aria-hidden="true" />
              <span>{{ isCreating ? 'Membuat Pendaftaran...' : 'Buat Pendaftaran & Lanjut Berkas' }}</span>
            </button>
          </div>
        </form>
      </section>
    </template>

    <BaseDialog
      :open="Boolean(confirmSubmitTarget)"
      title="Konfirmasi Kirim Pendaftaran"
      @close="confirmSubmitTarget = null"
    >
      <p>
        Anda akan mengirimkan pengajuan
        <strong class="mono">{{ confirmSubmitTarget?.noPendaftaran }}</strong> ke tim panitia untuk
        diverifikasi berkasnya.
      </p>
      <div class="callout callout-info mt-3 text-sm">
        <CheckCircle2 :size="18" aria-hidden="true" />
        <span>Setelah semua berkas wajib Valid, status otomatis berubah menjadi Terverifikasi.</span>
      </div>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="confirmSubmitTarget = null">Batal</button>
        <button type="button" class="btn btn-primary" :disabled="isSubmittingFinal" @click="executeSubmitFinal">
          {{ isSubmittingFinal ? 'Mengirim...' : 'Ya, Kirim Sekarang' }}
        </button>
      </template>
    </BaseDialog>
  </AppLayout>
</template>

<style scoped>
.reg-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.reg-no {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--brand-primary);
}

.jalur-radio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 0.75rem;
}

.jalur-option {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.9rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-surface);
  cursor: pointer;
}

.jalur-option.is-selected {
  border-color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
}

.fee-tag {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--brand-accent);
  background-color: var(--brand-accent-soft);
  padding: 0.16rem 0.45rem;
  border-radius: 999px;
}
</style>
