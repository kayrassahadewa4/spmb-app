<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Users,
} from 'lucide-vue-next';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageHeroBanner from '../../components/PageHeroBanner.vue';
import {
  ApiError,
  dashboardApi,
  jalurApi,
  pendaftaranApi,
  prodiApi,
} from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { usePublicDataStore } from '../../stores/publicData';
import { useToastStore } from '../../stores/toast';
import type {
  JalurSeleksi,
  Pendaftaran,
  ProgramStudi,
  RekomendasiPersonalPendaftar,
} from '../../types/spmb';
import { formatRupiah, summarizeProfileDescription } from '../../utils/formatters';
import { getMajorMeta, kuotaRatio } from '../../utils/smkMajors';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const publicData = usePublicDataStore();
const toastStore = useToastStore();

const loading = ref(true);
const errorMessage = ref('');
const prodi = ref<ProgramStudi | null>(null);
const rekomendasi = ref<ProgramStudi[]>([]);
const jalurs = ref<JalurSeleksi[]>([]);
const existingRegistrations = ref<Pendaftaran[]>([]);
const personalRec = ref<RekomendasiPersonalPendaftar | null>(null);

const selectedProdiIds = ref<number[]>([]);
const selectedJalurId = ref<number | null>(null);
const isSubmitting = ref(false);
const regError = ref('');

const currentId = computed(() => Number(route.params.id));

const isYoutubeOrEmbed = computed(() => {
  const url = (prodi.value?.videoUrl || '').toLowerCase();
  return (
    url.includes('youtube.com/embed') ||
    url.includes('youtube-nocookie.com/embed') ||
    url.includes('youtu.be/') ||
    url.includes('youtube.com/watch') ||
    url.includes('vimeo.com')
  );
});

const normalizedEmbedUrl = computed(() => {
  const raw = prodi.value?.videoUrl || '';
  if (raw.includes('youtube.com/watch')) {
    try {
      const parsed = new URL(raw);
      const vid = parsed.searchParams.get('v');
      if (vid) return `https://www.youtube-nocookie.com/embed/${vid}`;
    } catch {
      return raw;
    }
  }
  if (raw.includes('youtu.be/')) {
    const id = raw.split('youtu.be/')[1]?.split(/[?&#]/)[0];
    if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  return raw;
});

const captionTrackUrl = computed(() => {
  const video = prodi.value?.videoUrl || '';
  if (!video.startsWith('/media/video/')) return undefined;
  if (video.endsWith('.mp4')) {
    return video.replace(/\.mp4$/i, '.vtt');
  }
  if (video.endsWith('.webm')) {
    return video.replace(/\.webm$/i, '.vtt');
  }
  return undefined;
});

const fullDescription = computed(() => {
  if (!prodi.value) return '';
  return prodi.value.deskripsi?.trim() || getMajorMeta(prodi.value.kodeProdi).summary;
});

const profileSummary = computed(() =>
  summarizeProfileDescription(fullDescription.value, 2, 230),
);

const totalBiayaPreview = computed(() => selectedProdiIds.value.length * 50_000);

const selectedChoicesDetail = computed(() =>
  selectedProdiIds.value
    .map((id) => publicData.prodis.find((item) => item.id === id))
    .filter((item): item is ProgramStudi => Boolean(item)),
);

const existingReg = computed(() => existingRegistrations.value[0] ?? null);

const currentProdiInterestStat = computed(() =>
  personalRec.value?.statistikMinatPendaftar.sebaranJurusan.find(
    (item) => item.id === prodi.value?.id,
  ) ?? null,
);

const displayedRecommendations = computed(() => {
  if (!personalRec.value || !prodi.value) return rekomendasi.value;
  const statsById = new Map(
    personalRec.value.statistikMinatPendaftar.sebaranJurusan.map((s) => [s.id, s]),
  );
  const candidates = publicData.prodis
    .filter((item) => item.id !== prodi.value?.id)
    .map((item) => {
      const st = statsById.get(item.id);
      const baseRec = rekomendasi.value.find((r) => r.id === item.id);
      return {
        ...item,
        persenKecocokan: st?.skorMinatPersonal ?? baseRec?.persenKecocokan ?? 65,
        totalPeminat: st?.totalPeminat ?? item.totalPeminat ?? 0,
        kataKunciCocok:
          baseRec?.kataKunciCocok ??
          (item.kataKunciMinat || '')
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean)
            .slice(0, 4),
      };
    })
    .sort((a, b) => (b.persenKecocokan ?? 0) - (a.persenKecocokan ?? 0));
  return candidates.slice(0, 2);
});

async function loadDetail() {
  loading.value = true;
  errorMessage.value = '';
  regError.value = '';
  try {
    const [, detail, jalurList] = await Promise.all([
      publicData.ensureLoaded(),
      prodiApi.getDetail(currentId.value),
      jalurApi.listActive(),
    ]);
    prodi.value = detail.jurusan;
    rekomendasi.value = detail.rekomendasi;
    jalurs.value = jalurList;
    selectedProdiIds.value = [detail.jurusan.id];
    if (!selectedJalurId.value && jalurList.length > 0) {
      selectedJalurId.value = jalurList[0].id;
    }

    if (authStore.isAuthenticated && !authStore.isAdmin) {
      const [mine, dash] = await Promise.all([
        pendaftaranApi.listMine(),
        dashboardApi.getPendaftar().catch(() => null),
      ]);
      existingRegistrations.value = mine;
      personalRec.value = dash?.rekomendasiPersonal ?? null;
    } else {
      existingRegistrations.value = [];
      personalRec.value = null;
    }
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError
        ? err.message
        : 'Gagal memuat detail jurusan SMK.';
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);
watch(() => route.params.id, loadDetail);

function toggleProdiSelection(id: number) {
  regError.value = '';
  const idx = selectedProdiIds.value.indexOf(id);
  if (idx >= 0) {
    if (selectedProdiIds.value.length === 1) {
      regError.value = 'Minimal harus ada 1 jurusan terpilih.';
      return;
    }
    selectedProdiIds.value.splice(idx, 1);
    return;
  }

  if (selectedProdiIds.value.length >= 2) {
    regError.value = 'Pemilihan jurusan dibatasi maksimal 2 jurusan.';
    return;
  }
  selectedProdiIds.value.push(id);
}

async function handleSubmitRegistration() {
  regError.value = '';

  if (!authStore.isAuthenticated) {
    await router.push({
      path: '/login',
      query: { redirect: `/jurusan/${currentId.value}` },
    });
    return;
  }

  if (authStore.isAdmin) {
    await router.push('/admin/prodi');
    return;
  }

  if (selectedProdiIds.value.length === 0 || selectedProdiIds.value.length > 2) {
    regError.value = 'Pilih 1 hingga maksimal 2 jurusan SMK tanpa duplikasi.';
    return;
  }

  isSubmitting.value = true;
  try {
    const created = await pendaftaranApi.create({
      jalurId: selectedJalurId.value ?? undefined,
      prodiIds: selectedProdiIds.value,
    });
    toastStore.show(
      `Pendaftaran ${created.noPendaftaran} berhasil dibuat! Silakan lanjutkan unggah berkas wajib.`,
      'success',
    );
    await router.push('/pendaftar/berkas');
  } catch (err) {
    regError.value =
      err instanceof ApiError
        ? err.message
        : 'Gagal menyimpan pengajuan pendaftaran.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="jurusan-detail-page">
    <PageHeroBanner v-if="prodi">
      <div class="site-container banner-split">
        <div>
          <router-link
            to="/jurusan"
            class="inline-flex items-center gap-2 text-sm font-semibold text-white/90 hover:text-white mb-3 no-underline"
          >
            <ArrowLeft :size="16" aria-hidden="true" />
            Kembali ke Daftar Jurusan
          </router-link>
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="page-banner-kicker !mb-0">
              <BookOpen :size="14" aria-hidden="true" />
              {{ prodi.fakultas }}
            </span>
            <span class="mono rounded-full border border-white/35 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
              {{ prodi.kodeProdi }}
            </span>
          </div>
          <h1>{{ prodi.namaProdi }}</h1>
          <p class="banner-desc mt-2">
            {{ profileSummary.summary }}
          </p>
        </div>

        <div class="card min-w-[240px] border-t-4 border-[var(--brand-primary)] p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-muted">
            Daya Tampung Jurusan
          </p>
          <p class="mt-1 text-2xl font-bold tabular text-[var(--brand-primary)]">
            {{ prodi.sisaKuota ?? prodi.kuota }} / {{ prodi.kuota }} Kursi
          </p>
          <p class="text-xs text-muted mt-1">
            {{ prodi.totalPeminat ?? 0 }} peminat terdaftar · {{ kuotaRatio(prodi) }}% terisi
          </p>
          <p
            v-if="currentProdiInterestStat"
            class="mt-2 rounded-lg bg-[var(--brand-primary-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--brand-primary)] tabular"
          >
            Minat Personal Anda: {{ currentProdiInterestStat.skorMinatPersonal }}% ·
            Statistik Minat: {{ currentProdiInterestStat.persenMinatPendaftar }}%
            (P1: {{ currentProdiInterestStat.peminatPilihan1 }}, P2: {{ currentProdiInterestStat.peminatPilihan2 }})
          </p>
        </div>
      </div>
    </PageHeroBanner>

    <div class="site-container py-8">
      <p v-if="loading" class="text-muted">Memuat detail jurusan dan rekomendasi...</p>

      <div v-else-if="errorMessage" class="callout callout-danger" role="alert">
        <span>{{ errorMessage }}</span>
      </div>

      <template v-else-if="prodi">
        <div class="grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
          <!-- Kolom Kiri: Multimedia (Video Embed/HTML5 + Foto), Ringkasan JS, Kompetensi -->
          <div class="lg:col-span-7 flex flex-col gap-6">
            <section class="card" aria-labelledby="media-heading">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 id="media-heading" class="flex items-center gap-2">
                  <Film :size="20" aria-hidden="true" />
                  Video Profil &amp; Dokumentasi Jurusan
                </h2>
                <span class="rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-primary)]">
                  Multimedia Profil
                </span>
              </div>

              <!-- Tag media HTML5 Video atau Iframe Embed -->
              <div v-if="prodi.videoUrl" class="overflow-hidden rounded-xl border border-[var(--border-color)] bg-black shadow-sm">
                <iframe
                  v-if="isYoutubeOrEmbed"
                  :src="normalizedEmbedUrl"
                  :title="`Video profil jurusan ${prodi.namaProdi}`"
                  class="aspect-video w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen
                ></iframe>
                <video
                  v-else
                  :key="prodi.videoUrl"
                  :src="prodi.videoUrl"
                  controls
                  preload="metadata"
                  :poster="prodi.fotoUrl || undefined"
                  class="aspect-video w-full"
                >
                  <track
                    v-if="captionTrackUrl"
                    :src="captionTrackUrl"
                    kind="captions"
                    srclang="id"
                    label="Bahasa Indonesia"
                    default
                  />
                  Browser Anda tidak mendukung pemutaran video HTML5.
                </video>
              </div>

              <figure class="mt-4">
                <img
                  :src="prodi.fotoUrl || '/hero-beranda-smk.jpg'"
                  :alt="`Foto profil jurusan ${prodi.namaProdi}`"
                  width="1280"
                  height="720"
                  class="aspect-video w-full rounded-xl border border-[var(--border-color)] object-cover shadow-sm"
                />
                <figcaption class="mt-2 flex items-center gap-1.5 text-xs text-muted">
                  <ImageIcon :size="14" aria-hidden="true" />
                  Dokumentasi kegiatan belajar praktik {{ prodi.namaProdi }} SMK Tunas Media.
                </figcaption>
              </figure>
            </section>

            <!-- Ringkasan Profil Otomatis via JavaScript -->
            <section class="card" aria-labelledby="profil-summary-heading">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 id="profil-summary-heading" class="flex items-center gap-2">
                  <Sparkles :size="20" aria-hidden="true" />
                  Ringkasan Profil Jurusan (Otomatis JS)
                </h2>
                <span class="mono rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-muted">
                  {{ profileSummary.wordCount }} kata diringkas
                </span>
              </div>

              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
                <p class="text-sm leading-relaxed text-[var(--text-primary)] font-medium">
                  {{ profileSummary.summary }}
                </p>
                <ul v-if="profileSummary.highlights.length > 1" class="mt-3 flex flex-col gap-1.5" role="list">
                  <li
                    v-for="(point, idx) in profileSummary.highlights"
                    :key="idx"
                    class="flex items-start gap-2 text-xs text-muted"
                  >
                    <CheckCircle2 :size="14" class="mt-0.5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                    <span>{{ point }}</span>
                  </li>
                </ul>
              </div>

              <details class="mt-4 rounded-xl border border-[var(--border-color)] bg-white p-3.5">
                <summary class="cursor-pointer text-sm font-bold text-[var(--brand-primary)]">
                  Baca Deskripsi Lengkap Jurusan
                </summary>
                <p class="mt-3 text-sm leading-relaxed text-muted">
                  {{ fullDescription }}
                </p>
              </details>

              <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="rounded-xl bg-[var(--bg-subtle)] p-4">
                  <h3 class="text-sm font-bold mb-2">Fokus Kompetensi Utama</h3>
                  <ul class="flex flex-col gap-1.5" role="list">
                    <li
                      v-for="comp in getMajorMeta(prodi.kodeProdi).kompetensi"
                      :key="comp"
                      class="flex items-start gap-2 text-sm text-muted"
                    >
                      <CheckCircle2 :size="15" class="mt-0.5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                      <span>{{ comp }}</span>
                    </li>
                  </ul>
                </div>

                <div class="rounded-xl bg-[var(--bg-subtle)] p-4">
                  <h3 class="text-sm font-bold mb-2">Prospek Karir Lulusan</h3>
                  <div class="flex flex-wrap gap-1.5">
                    <span
                      v-for="career in getMajorMeta(prodi.kodeProdi).prospekKarir"
                      :key="career"
                      class="rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand-primary)]"
                    >
                      {{ career }}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Kolom Kanan: Form Pendaftaran Maksimal 2 Jurusan -->
          <aside class="lg:col-span-5">
            <section class="card border-t-4 border-[var(--brand-primary)]" aria-labelledby="daftar-jurusan-heading">
              <div class="flex items-center justify-between gap-2">
                <h2 id="daftar-jurusan-heading" class="flex items-center gap-2">
                  <Layers :size="20" aria-hidden="true" />
                  Pilih Jurusan Pendaftaran
                </h2>
                <span class="mono rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-primary)]">
                  {{ selectedProdiIds.length }} / 2 Jurusan
                </span>
              </div>
              <p class="mt-1 text-sm text-muted">
                Anda dapat memilih <strong>1 atau maksimal 2 jurusan</strong> (tidak ganda). Biaya pendaftaran:
                <strong>Rp 50.000 per pilihan jurusan</strong>.
              </p>

              <div v-if="existingReg" class="callout callout-success mt-4 text-sm">
                <CheckCircle2 :size="18" aria-hidden="true" />
                <div>
                  <strong>Pendaftaran Sudah Tercatat ({{ existingReg.noPendaftaran }})</strong>
                  <p class="mt-1">
                    Anda sudah terdaftar pada SPMB SMK Tunas Media. Kelola berkas atau selesaikan tahapan di portal pendaftar.
                  </p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <router-link to="/pendaftar/berkas" class="btn btn-primary btn-sm">
                      Kelola Berkas
                    </router-link>
                    <router-link to="/pendaftar/pembayaran" class="btn btn-secondary btn-sm">
                      Cek Checkout
                    </router-link>
                  </div>
                </div>
              </div>

              <form v-else class="form-stack mt-4" @submit.prevent="handleSubmitRegistration">
                <fieldset class="border-0 p-0 m-0">
                  <legend class="text-sm font-bold text-[var(--text-primary)] mb-2">
                    Daftar Jurusan Aktif (Maksimal 2 Pilihan)
                  </legend>
                  <div class="flex flex-col gap-2.5">
                    <label
                      v-for="item in publicData.prodis"
                      :key="item.id"
                      :for="`pick-prodi-${item.id}`"
                      class="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 transition"
                      :class="
                        selectedProdiIds.includes(item.id)
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]/50'
                          : 'border-[var(--border-color)] bg-white hover:border-[var(--brand-primary)]/50'
                      "
                    >
                      <div class="flex items-start gap-2.5">
                        <input
                          :id="`pick-prodi-${item.id}`"
                          type="checkbox"
                          class="mt-1 h-4 w-4"
                          :checked="selectedProdiIds.includes(item.id)"
                          :disabled="
                            !selectedProdiIds.includes(item.id) &&
                            selectedProdiIds.length >= 2
                          "
                          @change="toggleProdiSelection(item.id)"
                        />
                        <div>
                          <span class="block text-sm font-bold text-[var(--text-primary)]">
                            {{ item.namaProdi }}
                          </span>
                          <span class="text-xs text-muted">
                            {{ item.kodeProdi }} · Sisa kuota {{ item.sisaKuota ?? item.kuota }} siswa
                          </span>
                        </div>
                      </div>
                      <span
                        v-if="selectedProdiIds.includes(item.id)"
                        class="mono shrink-0 rounded-full bg-[var(--brand-primary)] px-2.5 py-0.5 text-xs font-bold text-white"
                      >
                        Pilihan {{ selectedProdiIds.indexOf(item.id) + 1 }}
                      </span>
                    </label>
                  </div>
                </fieldset>

                <div v-if="jalurs.length > 0" class="field">
                  <label for="detail-jalur">Jalur Seleksi Pendaftaran</label>
                  <select id="detail-jalur" v-model="selectedJalurId" class="field-control">
                    <option v-for="j in jalurs" :key="j.id" :value="j.id">
                      {{ j.namaJalur }} ({{ j.kodeJalur }})
                    </option>
                  </select>
                </div>

                <div class="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
                  <div class="flex items-center justify-between text-xs text-muted">
                    <span>Ringkasan Pilihan Jurusan</span>
                    <span class="tabular font-semibold">{{ selectedProdiIds.length }} pilihan</span>
                  </div>
                  <ul class="mt-2 flex flex-col gap-1 text-sm font-semibold" role="list">
                    <li v-for="(choice, i) in selectedChoicesDetail" :key="choice.id">
                      {{ i + 1 }}. {{ choice.namaProdi }} ({{ choice.kodeProdi }})
                    </li>
                  </ul>
                  <div class="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-2.5">
                    <span class="text-sm font-semibold">Estimasi Biaya Checkout</span>
                    <strong class="text-lg tabular text-[var(--brand-primary)]">
                      {{ formatRupiah(totalBiayaPreview) }}
                    </strong>
                  </div>
                </div>

                <div v-if="regError" class="callout callout-danger text-sm" role="alert">
                  <span>{{ regError }}</span>
                </div>

                <button
                  type="submit"
                  class="btn btn-primary w-full"
                  :disabled="isSubmitting || selectedProdiIds.length === 0"
                >
                  <span>
                    {{
                      !authStore.isAuthenticated
                        ? 'Masuk & Daftarkan Pilihan Jurusan'
                        : isSubmitting
                          ? 'Memproses Pendaftaran...'
                          : `Daftar ${selectedProdiIds.length} Jurusan & Lanjut Unggah Berkas`
                    }}
                  </span>
                  <ArrowRight :size="17" aria-hidden="true" />
                </button>
              </form>
            </section>
          </aside>
        </div>

        <!-- Rekomendasi 2 Jurusan Lain dari Backend berdasarkan kesamaan kata kunci minat -->
        <section class="mt-10" aria-labelledby="rekomendasi-heading">
          <div class="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <h2 id="rekomendasi-heading" class="flex items-center gap-2">
                <Users :size="20" aria-hidden="true" />
                {{
                  personalRec
                    ? 'Rekomendasi 2 Jurusan Personal untuk Anda'
                    : 'Rekomendasi 2 Jurusan Serupa untuk Anda'
                }}
              </h2>
              <p class="text-sm text-muted">
                {{
                  personalRec
                    ? personalRec.ringkasanProfilMinat
                    : 'Dihitung oleh backend berdasarkan kesamaan kata kunci minat dan profil kompetensi keahlian.'
                }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
            <article
              v-for="rec in displayedRecommendations"
              :key="rec.id"
              class="card flex flex-col justify-between gap-4 border-t-4 border-[var(--brand-primary)]"
            >
              <div class="flex flex-col gap-3 sm:flex-row">
                <img
                  :src="rec.fotoUrl || '/hero-beranda-smk.jpg'"
                  :alt="`Foto jurusan rekomendasi ${rec.namaProdi}`"
                  width="1280"
                  height="720"
                  class="aspect-video w-full sm:w-44 shrink-0 rounded-lg border border-[var(--border-color)] object-cover"
                />
                <div class="flex-1 min-w-0">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="mono rounded bg-[var(--brand-primary-soft)] px-2 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
                      {{ rec.kodeProdi }}
                    </span>
                    <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                      Kecocokan {{ rec.persenKecocokan ?? 60 }}%
                    </span>
                  </div>
                  <h3 class="mt-2 font-bold">{{ rec.namaProdi }}</h3>
                  <p class="mt-1 text-xs text-muted line-clamp-2">
                    {{ summarizeProfileDescription(rec.deskripsi || getMajorMeta(rec.kodeProdi).summary, 1, 120).summary }}
                  </p>
                  <div v-if="rec.kataKunciCocok?.length" class="mt-2 flex flex-wrap gap-1">
                    <span
                      v-for="kw in rec.kataKunciCocok"
                      :key="kw"
                      class="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-muted border border-[var(--border-color)]"
                    >
                      #{{ kw }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between border-t border-[var(--border-color)] pt-3">
                <span class="text-xs text-muted tabular">
                  Sisa Kuota: <strong>{{ rec.sisaKuota ?? rec.kuota }}</strong> / {{ rec.kuota }} siswa
                </span>
                <router-link :to="`/jurusan/${rec.id}`" class="btn btn-secondary btn-sm">
                  Lihat Detail Jurusan
                  <ArrowRight :size="15" aria-hidden="true" />
                </router-link>
              </div>
            </article>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>
