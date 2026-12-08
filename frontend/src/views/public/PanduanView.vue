<script setup lang="ts">
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileText,
  HelpCircle,
  UserPlus,
} from 'lucide-vue-next';
import PageHeroBanner from '../../components/PageHeroBanner.vue';
import { ALUR_STEPS, DOKUMEN_WAJIB, FAQ_ITEMS } from '../../utils/smkMajors';
</script>

<template>
  <div class="panduan-page">
    <PageHeroBanner>
      <div class="site-container banner-split">
        <div>
          <span class="page-banner-kicker">
            <Compass :size="14" aria-hidden="true" />
            Panduan Pendaftaran &amp; Bantuan
          </span>
          <h1>Alur 6 Tahap, Dokumen &amp; Tanya Jawab</h1>
          <p class="banner-desc mt-2">
            Ikuti langkah-langkah berikut agar proses pendaftaran calon murid baru SMK Tunas Media
            berjalan lancar dari awal hingga pengumuman hasil seleksi.
          </p>
        </div>
        <div class="card panduan-actions">
          <div class="flex flex-wrap gap-2">
            <router-link to="/register" class="btn btn-primary">
              <UserPlus :size="17" aria-hidden="true" />
              Daftar Akun Sekarang
            </router-link>
            <router-link to="/beranda" class="btn btn-secondary">
              Kembali ke Beranda
            </router-link>
          </div>
        </div>
      </div>
    </PageHeroBanner>

    <section class="panduan-body">
      <div class="site-container">
        <div class="section-head">
          <h2>Tahapan Resmi SPMB SMK Tunas Media</h2>
          <p class="text-sm text-muted">
            Setiap status tahap dapat dipantau secara langsung pada Beranda Pendaftar Anda.
          </p>
        </div>

        <ol class="steps-grid mt-4">
          <li v-for="step in ALUR_STEPS" :key="step.no" class="card step-card">
            <div class="step-top">
              <span class="step-num mono">{{ step.no }}</span>
              <span class="step-line" aria-hidden="true"></span>
            </div>
            <h3>{{ step.title }}</h3>
            <p class="text-sm text-muted">{{ step.desc }}</p>
          </li>
        </ol>

        <div class="guide-columns mt-6">
          <section class="card" aria-labelledby="dokumen-heading">
            <div class="flex items-center gap-2">
              <FileText :size="19" aria-hidden="true" />
              <h2 id="dokumen-heading">Daftar Dokumen yang Harus Disiapkan</h2>
            </div>
            <p class="text-sm text-muted mt-2">
              Siapkan pindaian (scan) atau foto yang terbaca jelas dalam format PDF, JPG, atau PNG:
            </p>
            <ul class="checklist mt-4" role="list">
              <li v-for="doc in DOKUMEN_WAJIB" :key="doc">
                <CheckCircle2 :size="16" aria-hidden="true" />
                <span>{{ doc }}</span>
              </li>
            </ul>
            <router-link to="/beranda" class="btn btn-secondary btn-sm mt-4">
              Cek Kuota &amp; Jalur di Beranda
              <ArrowRight :size="15" aria-hidden="true" />
            </router-link>
          </section>

          <section aria-labelledby="faq-heading">
            <div class="flex items-center gap-2 mb-3">
              <HelpCircle :size="19" aria-hidden="true" />
              <h2 id="faq-heading">Pertanyaan yang Sering Diajukan (FAQ)</h2>
            </div>
            <div class="faq-group mt-3">
              <details
                v-for="(item, idx) in FAQ_ITEMS"
                :key="item.q"
                class="faq-item card"
                name="spmb-faq"
                :open="idx === 0"
              >
                <summary class="faq-summary">
                  <span>{{ item.q }}</span>
                  <ChevronDown :size="18" class="faq-chevron" aria-hidden="true" />
                </summary>
                <p class="faq-answer text-sm text-muted">{{ item.a }}</p>
              </details>
            </div>
          </section>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.banner-desc {
  max-inline-size: 62ch;
}

.panduan-actions {
  padding: 0.95rem 1.05rem;
  border-block-start: 3px solid var(--brand-primary);
}

.panduan-body {
  padding-block: 2.3rem 3.5rem;
}

.steps-grid {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(265px, 1fr));
  gap: 1.1rem;
}

.step-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.step-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.step-top {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}

.step-num {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
  padding: 0.28rem 0.65rem;
  border-radius: 0.45rem;
}

.step-line {
  flex: 1;
  block-size: 1px;
  background-color: var(--border-color);
}

.guide-columns {
  display: grid;
  grid-template-columns: 0.95fr 1.25fr;
  gap: 1.6rem;
  align-items: start;
}

.checklist {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.checklist li {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  font-size: 0.9rem;
}

.checklist svg {
  color: var(--brand-primary);
  margin-block-start: 0.16rem;
  flex-shrink: 0;
}

.faq-group {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.faq-item {
  padding: 0;
  overflow: hidden;
}

.faq-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1.2rem;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  list-style: none;
}

.faq-summary::-webkit-details-marker {
  display: none;
}

.faq-chevron {
  color: var(--text-muted);
  flex-shrink: 0;
  transition: transform 0.2s ease;
}

.faq-item[open] .faq-chevron {
  transform: rotate(180deg);
  color: var(--brand-primary);
}

.faq-item[open] .faq-summary {
  color: var(--brand-primary);
  border-block-end: 1px solid var(--border-color);
}

.faq-answer {
  padding: 0.95rem 1.2rem 1.15rem;
  line-height: 1.65;
}

@media (max-width: 900px) {
  .guide-columns {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .step-card:hover {
    transform: none;
  }
  .faq-chevron {
    transition: none;
  }
}
</style>
