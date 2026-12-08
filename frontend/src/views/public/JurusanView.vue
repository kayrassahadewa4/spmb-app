<script setup lang="ts">
import { ArrowRight, BookOpen, CheckCircle2, Film, GraduationCap, Sparkles } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import BaseDialog from '../../components/BaseDialog.vue';
import PageHeroBanner from '../../components/PageHeroBanner.vue';
import { usePublicDataStore } from '../../stores/publicData';
import type { ProgramStudi } from '../../types/spmb';
import { summarizeProfileDescription } from '../../utils/formatters';
import { getMajorMeta, kuotaRatio } from '../../utils/smkMajors';

const publicData = usePublicDataStore();
const selectedBidang = ref('SEMUA');
const videoPreviewProdi = ref<ProgramStudi | null>(null);

function isEmbedVideo(url: string | null | undefined): boolean {
  const lower = (url || '').toLowerCase();
  return (
    lower.includes('youtube.com/embed') ||
    lower.includes('youtube-nocookie.com/embed') ||
    lower.includes('youtu.be/') ||
    lower.includes('youtube.com/watch') ||
    lower.includes('vimeo.com')
  );
}

function toEmbedUrl(raw: string | null | undefined): string {
  const url = raw || '';
  if (url.includes('youtube.com/watch')) {
    try {
      const vid = new URL(url).searchParams.get('v');
      if (vid) return `https://www.youtube-nocookie.com/embed/${vid}`;
    } catch {
      return url;
    }
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split(/[?&#]/)[0];
    if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  return url;
}

const bidangList = computed(() => {
  const unique = new Set(publicData.prodis.map((p) => p.fakultas));
  return ['SEMUA', ...Array.from(unique)];
});

const filteredProdis = computed(() => {
  if (selectedBidang.value === 'SEMUA') return publicData.prodis;
  return publicData.prodis.filter((p) => p.fakultas === selectedBidang.value);
});

onMounted(() => {
  void publicData.ensureLoaded();
});
</script>

<template>
  <div class="jurusan-page">
    <PageHeroBanner>
      <div class="site-container banner-split">
        <div>
          <span class="page-banner-kicker">
            <BookOpen :size="14" aria-hidden="true" />
            Program &amp; Konsentrasi Keahlian
          </span>
          <h1>Empat Jurusan Unggulan SMK Tunas Media</h1>
          <p class="banner-desc mt-2">
            Kenali fokus materi pembelajaran, proyek kejuruan, prospek karir lulusan, serta kuota
            daya tampung masing-masing konsentrasi keahlian sebelum mendaftar.
          </p>
        </div>
        <div class="summary-pill card">
          <GraduationCap :size="20" aria-hidden="true" />
          <div>
            <strong class="tabular">{{ publicData.totalSisaKuota }} Kursi Tersedia</strong>
            <span class="text-xs text-muted">dari total {{ publicData.totalKuota }} kuota</span>
          </div>
        </div>
      </div>
    </PageHeroBanner>

    <section class="jurusan-body">
      <div class="site-container">
        <div class="filter-bar" role="group" aria-label="Filter Bidang Keahlian">
          <button
            v-for="bidang in bidangList"
            :key="bidang"
            type="button"
            class="filter-chip"
            :class="{ 'is-active': selectedBidang === bidang }"
            :aria-pressed="selectedBidang === bidang"
            @click="selectedBidang = bidang"
          >
            {{ bidang === 'SEMUA' ? 'Semua Bidang Keahlian' : bidang }}
          </button>
        </div>

        <p v-if="publicData.loading && publicData.prodis.length === 0" class="text-muted mt-4">
          Memuat daftar jurusan SMK...
        </p>

        <div v-else class="detail-majors-grid mt-5">
          <article
            v-for="prodi in filteredProdis"
            :key="prodi.id"
            class="card detail-major-card overflow-hidden"
            :class="`tone-${getMajorMeta(prodi.kodeProdi).tone}`"
          >
            <img
              :src="prodi.fotoUrl || '/hero-beranda-smk.jpg'"
              :alt="`Foto jurusan ${prodi.namaProdi}`"
              width="1280"
              height="720"
              class="aspect-video w-full rounded-lg border border-[var(--border-color)] object-cover"
            />

            <div class="major-head">
              <div class="flex items-center gap-3">
                <span class="major-icon" aria-hidden="true">
                  <component :is="getMajorMeta(prodi.kodeProdi).icon" :size="21" />
                </span>
                <div>
                  <span class="major-field">{{ prodi.fakultas }}</span>
                  <h2>{{ prodi.namaProdi }}</h2>
                </div>
              </div>
              <span class="code-badge mono">{{ prodi.kodeProdi }}</span>
            </div>

            <p class="text-sm text-muted">
              {{ summarizeProfileDescription(prodi.deskripsi || getMajorMeta(prodi.kodeProdi).summary, 2, 165).summary }}
            </p>

            <div class="detail-lists">
              <div class="sub-box">
                <h3 class="sub-heading">Fokus Kompetensi</h3>
                <ul class="mini-list" role="list">
                  <li v-for="comp in getMajorMeta(prodi.kodeProdi).kompetensi" :key="comp">
                    <CheckCircle2 :size="14" aria-hidden="true" />
                    <span>{{ comp }}</span>
                  </li>
                </ul>
              </div>

              <div class="sub-box">
                <h3 class="sub-heading">Prospek Lulusan</h3>
                <div class="career-chips">
                  <span
                    v-for="career in getMajorMeta(prodi.kodeProdi).prospekKarir"
                    :key="career"
                    class="career-chip"
                  >
                    <Sparkles :size="12" aria-hidden="true" />
                    {{ career }}
                  </span>
                </div>
              </div>
            </div>

            <div class="major-card-foot">
              <div class="quota-summary">
                <div class="flex justify-between text-xs">
                  <span class="text-muted">
                    Sisa Kuota: <strong>{{ prodi.sisaKuota ?? prodi.kuota }}</strong> / {{ prodi.kuota }} siswa
                  </span>
                  <span class="tabular text-muted">{{ kuotaRatio(prodi) }}% terisi</span>
                </div>
                <div class="quota-bar-track" aria-hidden="true">
                  <div
                    class="quota-bar-fill"
                    :class="{ 'is-terracotta': getMajorMeta(prodi.kodeProdi).tone === 'terracotta' }"
                    :style="{ width: `${kuotaRatio(prodi)}%` }"
                  ></div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  v-if="prodi.videoUrl"
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click="videoPreviewProdi = prodi"
                >
                  <Film :size="15" aria-hidden="true" />
                  Tonton Video
                </button>
                <router-link :to="`/jurusan/${prodi.id}`" class="btn btn-primary btn-sm">
                  Daftar Sekarang
                  <ArrowRight :size="15" aria-hidden="true" />
                </router-link>
              </div>
            </div>
          </article>
        </div>

        <section class="table-section mt-6" aria-labelledby="tabel-kuota-heading">
          <h2 id="tabel-kuota-heading" class="mb-3">Tabel Perbandingan Daya Tampung Jurusan</h2>
          <div class="table-wrapper mt-3">
            <table class="data-table">
              <caption>Daya Tampung Resmi Jurusan SMK Tunas Media Tahun Ajaran 2026/2027</caption>
              <thead>
                <tr>
                  <th scope="col">Konsentrasi Keahlian</th>
                  <th scope="col">Kode</th>
                  <th scope="col">Jenjang</th>
                  <th scope="col">Bidang Keahlian</th>
                  <th scope="col">Kuota</th>
                  <th scope="col">Diterima</th>
                  <th scope="col">Sisa Kuota</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="publicData.prodis.length === 0">
                  <td colspan="7" class="text-muted">Data jurusan belum tersedia.</td>
                </tr>
                <tr v-for="prodi in publicData.prodis" :key="`tbl-${prodi.id}`">
                  <th scope="row">{{ prodi.namaProdi }}</th>
                  <td data-label="Kode" class="mono">{{ prodi.kodeProdi }}</td>
                  <td data-label="Jenjang">{{ prodi.jenjang }}</td>
                  <td data-label="Bidang Keahlian">{{ prodi.fakultas }}</td>
                  <td data-label="Kuota" class="tabular">{{ prodi.kuota }} siswa</td>
                  <td data-label="Diterima" class="tabular">{{ prodi.terisiLulus ?? 0 }} siswa</td>
                  <td data-label="Sisa Kuota" class="tabular">
                    <strong>{{ prodi.sisaKuota ?? prodi.kuota }} siswa</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>

    <BaseDialog
      :open="Boolean(videoPreviewProdi)"
      :title="`Video Profil: ${videoPreviewProdi?.namaProdi || ''}`"
      wide
      @close="videoPreviewProdi = null"
    >
      <div v-if="videoPreviewProdi?.videoUrl" class="overflow-hidden rounded-xl bg-black">
        <iframe
          v-if="isEmbedVideo(videoPreviewProdi.videoUrl)"
          :src="toEmbedUrl(videoPreviewProdi.videoUrl)"
          :title="`Video profil ${videoPreviewProdi.namaProdi}`"
          class="aspect-video w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
        <video
          v-else
          :key="videoPreviewProdi.videoUrl"
          :src="videoPreviewProdi.videoUrl"
          :poster="videoPreviewProdi.fotoUrl || undefined"
          controls
          preload="metadata"
          class="aspect-video w-full"
        ></video>
      </div>
      <template #footer>
        <router-link
          v-if="videoPreviewProdi"
          :to="`/jurusan/${videoPreviewProdi.id}`"
          class="btn btn-primary"
          @click="videoPreviewProdi = null"
        >
          Lihat Detail &amp; Daftar
        </router-link>
        <button type="button" class="btn btn-secondary" @click="videoPreviewProdi = null">
          Tutup
        </button>
      </template>
    </BaseDialog>
  </div>
</template>

<style scoped>
.banner-desc {
  max-inline-size: 64ch;
}

.summary-pill {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 1.15rem;
  border-inline-start: 4px solid var(--brand-primary);
}

.summary-pill strong {
  display: block;
  font-size: 1.05rem;
}

.summary-pill svg {
  color: var(--brand-primary);
}

.jurusan-body {
  padding-block: 2.5rem 4rem;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-block-end: 1.5rem;
}

.filter-chip {
  min-block-size: 40px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-surface);
  color: var(--text-secondary);
  padding: 0.5rem 1.05rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.filter-chip:hover:not(.is-active) {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.filter-chip.is-active {
  background-color: var(--brand-primary);
  color: var(--brand-primary-ink);
  border-color: var(--brand-primary);
}

.table-section {
  margin-block-start: 2.5rem;
}

.detail-majors-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}

.detail-major-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  border-block-start: 3px solid var(--brand-primary);
}

.detail-major-card.tone-terracotta {
  border-block-start-color: var(--brand-accent);
}

.detail-major-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.major-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.major-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 44px;
  block-size: 44px;
  border-radius: var(--radius-md);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  flex-shrink: 0;
}

.tone-terracotta .major-icon {
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.major-field {
  display: block;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--brand-primary);
  margin-block-end: 0.15rem;
}

.tone-terracotta .major-field {
  color: var(--brand-accent);
}

.code-badge {
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.22rem 0.6rem;
  border-radius: 0.4rem;
  background-color: var(--bg-subtle);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.detail-lists {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.85rem;
}

.sub-box {
  padding: 0.85rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.sub-heading {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-secondary);
  margin-block-end: 0.5rem;
}

.mini-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}

.mini-list li {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.86rem;
}

.mini-list svg {
  color: var(--brand-primary);
  flex-shrink: 0;
}

.career-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.career-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.24rem 0.6rem;
  border-radius: 999px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.major-card-foot {
  margin-block-start: auto;
  padding-block-start: 0.85rem;
  border-block-start: 1px solid var(--border-color);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.9rem;
}

.quota-summary {
  flex: 1;
  min-inline-size: 180px;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

@media (max-width: 900px) {
  .detail-majors-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .detail-major-card:hover {
    transform: none;
  }
}
</style>
