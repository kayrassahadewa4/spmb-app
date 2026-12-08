<script setup lang="ts">
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileText,
  LogIn,
  Route,
  UserPlus,
  Users,
} from 'lucide-vue-next';
import { computed, onMounted } from 'vue';
import PageHeroBanner from '../../components/PageHeroBanner.vue';
import StatCard from '../../components/StatCard.vue';
import { useAuthStore } from '../../stores/auth';
import { usePublicDataStore } from '../../stores/publicData';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { DOKUMEN_WAJIB, getMajorMeta, kuotaRatio } from '../../utils/smkMajors';

const authStore = useAuthStore();
const publicData = usePublicDataStore();

const portalTarget = computed(() => {
  if (!authStore.isAuthenticated) return '/login';
  return authStore.isAdmin ? '/admin' : '/pendaftar';
});

onMounted(() => {
  void publicData.ensureLoaded();
});
</script>

<template>
  <div class="beranda-page">
    <PageHeroBanner variant="home">
      <div class="site-container banner-row">
        <div class="banner-copy">
          <div class="status-pill-row">
            <span class="live-chip">
              <span class="live-dot" aria-hidden="true"></span>
              Penerimaan TA 2026/2027 Dibuka
            </span>
            <span class="pill-note">Lulusan SMP / MTs Sederajat</span>
          </div>
          <h1>Beranda SPMB SMK Tunas Media</h1>
          <p class="banner-desc">
            Pusat informasi pendaftaran peserta didik baru. Tinjau kuota jurusan real-time, pilih
            jalur seleksi yang sesuai, lalu buat akun pendaftar untuk memulai pengisian biodata dan
            pengunggahan berkas.
          </p>
        </div>

        <div class="banner-actions card">
          <p class="action-card-label">Akses Pendaftaran Cepat</p>
          <div class="flex flex-col gap-2 mt-2">
            <template v-if="authStore.isAuthenticated">
              <router-link :to="portalTarget" class="btn btn-primary">
                Buka Dashboard Saya
                <ArrowRight :size="17" aria-hidden="true" />
              </router-link>
            </template>
            <template v-else>
              <router-link to="/register" class="btn btn-primary">
                <UserPlus :size="17" aria-hidden="true" />
                Buat Akun Pendaftar Baru
              </router-link>
              <router-link to="/login" class="btn btn-secondary">
                <LogIn :size="17" aria-hidden="true" />
                Masuk ke Portal Saya
              </router-link>
            </template>
            <router-link to="/panduan" class="btn btn-ghost btn-sm">
              <Compass :size="15" aria-hidden="true" />
              Lihat Alur &amp; Panduan Lengkap
            </router-link>
          </div>
        </div>
      </div>
    </PageHeroBanner>

    <section class="beranda-content">
      <div class="site-container">
        <div class="kpi-strip" aria-label="Ringkasan Kuota dan Jalur SPMB">
          <StatCard
            label="Jalur Seleksi Aktif"
            :value="`${publicData.jalurs.length} Jalur`"
            hint="Termasuk Beasiswa PIP & Reguler"
            :icon="Route"
            tone="primary"
          />
          <StatCard
            label="Konsentrasi Keahlian"
            :value="`${publicData.prodis.length} Jurusan`"
            hint="PPLG · DKV · MPLB · LPKC"
            :icon="BookOpen"
            tone="accent"
          />
          <StatCard
            label="Total Daya Tampung"
            :value="`${publicData.totalKuota} Siswa`"
            hint="Akumulasi seluruh jurusan SMK"
            :icon="Users"
            tone="success"
          />
          <StatCard
            label="Sisa Kursi Tersedia"
            :value="`${publicData.totalSisaKuota} Kursi`"
            hint="Diperbarui otomatis setelah kelulusan"
            :icon="Award"
            tone="warn"
          />
        </div>

        <div class="workspace-grid mt-6">
          <div class="main-col">
            <section class="panel-section" aria-labelledby="heading-jurusan">
              <div class="section-bar">
                <div>
                  <h2 id="heading-jurusan">Konsentrasi Keahlian SMK</h2>
                  <p class="text-sm text-muted">
                    Ringkasan daya tampung empat jurusan unggulan di SMK Tunas Media.
                  </p>
                </div>
                <router-link to="/jurusan" class="more-link">
                  Detail 4 Jurusan
                  <ArrowRight :size="15" aria-hidden="true" />
                </router-link>
              </div>

              <p v-if="publicData.loading && publicData.prodis.length === 0" class="text-muted">
                Memuat data jurusan...
              </p>
              <div v-else class="majors-cards">
                <article
                  v-for="prodi in publicData.prodis"
                  :key="prodi.id"
                  class="card major-summary-card"
                  :class="`tone-${getMajorMeta(prodi.kodeProdi).tone}`"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="major-icon" aria-hidden="true">
                      <component :is="getMajorMeta(prodi.kodeProdi).icon" :size="19" />
                    </span>
                    <span class="code-chip mono">{{ prodi.kodeProdi }}</span>
                  </div>
                  <h3>{{ prodi.namaProdi }}</h3>
                  <p class="text-xs text-muted">{{ getMajorMeta(prodi.kodeProdi).tagline }}</p>

                  <div class="quota-mini">
                    <div class="flex justify-between text-xs">
                      <span class="text-muted">
                        Sisa: <strong>{{ prodi.sisaKuota ?? prodi.kuota }}</strong> / {{ prodi.kuota }}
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
                </article>
              </div>
            </section>

            <section class="panel-section mt-6" aria-labelledby="heading-jalur">
              <div class="section-bar">
                <div>
                  <h2 id="heading-jalur">Jalur Seleksi yang Dibuka</h2>
                  <p class="text-sm text-muted">
                    Periode pendaftaran dan rincian biaya untuk setiap skema seleksi.
                  </p>
                </div>
                <router-link to="/jalur" class="more-link">
                  Jadwal &amp; Rincian Jalur
                  <ArrowRight :size="15" aria-hidden="true" />
                </router-link>
              </div>

              <p v-if="publicData.loading && publicData.jalurs.length === 0" class="text-muted">
                Memuat jalur seleksi...
              </p>
              <div v-else class="jalur-stack">
                <article v-for="jalur in publicData.jalurs" :key="jalur.id" class="card jalur-row">
                  <div class="jalur-row-info">
                    <div class="flex items-center gap-2">
                      <span class="code-chip mono">{{ jalur.kodeJalur }}</span>
                      <span class="text-xs text-muted">TA {{ jalur.tahunAkademik }}</span>
                    </div>
                    <h3 class="mt-2">{{ jalur.namaJalur }}</h3>
                    <p class="jalur-date text-xs text-muted mt-1">
                      <Calendar :size="13" aria-hidden="true" />
                      {{ formatTanggal(jalur.tanggalBuka) }} – {{ formatTanggal(jalur.tanggalTutup) }}
                    </p>
                  </div>

                  <div class="jalur-row-side">
                    <div class="fee-block">
                      <span class="text-xs text-muted">Biaya Daftar</span>
                      <strong
                        class="tabular"
                        :class="Number(jalur.biayaPendaftaran) === 0 ? 'fee-free' : 'fee-paid'"
                      >
                        {{ formatRupiah(jalur.biayaPendaftaran) }}
                      </strong>
                    </div>
                    <router-link
                      :to="authStore.isAuthenticated ? portalTarget : '/register'"
                      class="btn btn-secondary btn-sm"
                    >
                      Daftar
                      <ArrowRight :size="14" aria-hidden="true" />
                    </router-link>
                  </div>
                </article>
              </div>
            </section>
          </div>

          <aside class="side-col" aria-label="Informasi dan Persyaratan Sekolah">
            <section class="card notice-card">
              <div class="flex items-center gap-2">
                <ClipboardList :size="18" aria-hidden="true" />
                <h2>Info Panitia SPMB</h2>
              </div>
              <p class="text-sm text-muted mt-2">
                Seluruh proses verifikasi berkas, konfirmasi bukti bayar, dan penetapan kelulusan
                dilakukan oleh panitia SMK Tunas Media melalui sistem daring tanpa tatap muka wajib.
              </p>
              <div class="notice-highlight mt-3">
                <strong>Beasiswa Pendidikan PIP</strong>
                <p class="text-xs text-muted mt-1">
                  Peserta jalur PIP dibebaskan dari biaya pendaftaran (Rp 0) dan langsung terverifikasi lunas saat pengajuan dibuat.
                </p>
              </div>
            </section>

            <section class="card mt-4">
              <div class="flex items-center gap-2">
                <FileText :size="18" aria-hidden="true" />
                <h2>Berkas Wajib Disiapkan</h2>
              </div>
              <ul class="doc-list mt-3" role="list">
                <li v-for="doc in DOKUMEN_WAJIB" :key="doc">
                  <CheckCircle2 :size="15" aria-hidden="true" />
                  <span>{{ doc }}</span>
                </li>
              </ul>
              <router-link to="/panduan" class="btn btn-secondary btn-sm mt-4" style="width: 100%">
                Lihat Alur 6 Tahap &amp; FAQ
              </router-link>
            </section>
          </aside>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.banner-row {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.85fr);
  gap: clamp(1.5rem, 3vw, 2.5rem);
  align-items: center;
}

.status-pill-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin-block-end: 0.85rem;
}

.live-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.78rem;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.95);
  color: var(--brand-primary-hover);
  font-size: 0.78rem;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(17, 7, 36, 0.18);
}

.live-dot {
  inline-size: 7px;
  block-size: 7px;
  border-radius: 999px;
  background-color: var(--status-success-fg);
}

.pill-note {
  font-size: 0.78rem;
  font-weight: 600;
  color: #ffffff;
  background-color: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(8px);
  padding: 0.28rem 0.7rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.34);
}

.banner-copy h1 {
  font-size: clamp(1.75rem, 1.3rem + 1.5vw, 2.4rem);
  margin-block-end: 0.7rem;
}

.banner-actions {
  padding: 1.25rem;
  border-block-start: 3px solid var(--brand-primary);
}

.action-card-label {
  font-size: 0.82rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.flex-col {
  flex-direction: column;
}

.beranda-content {
  padding-block: 2.4rem 3.5rem;
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.workspace-grid {
  display: grid;
  grid-template-columns: 1.55fr 0.95fr;
  gap: 1.65rem;
  align-items: start;
}

.section-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  margin-block-end: 1rem;
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.87rem;
  font-weight: 700;
  text-decoration: none;
}

.more-link:hover {
  text-decoration: underline;
}

.majors-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.major-summary-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  border-block-start: 3px solid var(--brand-primary);
}

.major-summary-card.tone-terracotta {
  border-block-start-color: var(--brand-accent);
}

.major-summary-card:hover,
.jalur-row:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.major-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 36px;
  block-size: 36px;
  border-radius: var(--radius-md);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.tone-terracotta .major-icon {
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.code-chip {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.18rem 0.52rem;
  border-radius: 0.35rem;
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.tone-terracotta .code-chip {
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.quota-mini {
  margin-block-start: auto;
  padding-block-start: 0.65rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.jalur-stack {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.jalur-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.25rem;
}

.jalur-date {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
}

.jalur-row-side {
  display: flex;
  align-items: center;
  gap: 1.1rem;
}

.fee-block {
  text-align: end;
}

.fee-block strong {
  display: block;
  font-size: 0.96rem;
}

.fee-free {
  color: var(--status-success-fg);
}

.fee-paid {
  color: var(--brand-accent);
}

.notice-card {
  border-inline-start: 4px solid var(--brand-accent);
}

.notice-highlight {
  padding: 0.85rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.doc-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.doc-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.86rem;
  color: var(--text-secondary);
}

.doc-list svg {
  color: var(--brand-primary);
  margin-block-start: 0.16rem;
  flex-shrink: 0;
}

@media (max-width: 960px) {
  .banner-row,
  .workspace-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .majors-cards {
    grid-template-columns: 1fr;
  }

  .jalur-row-side {
    width: 100%;
    justify-content: space-between;
  }

  .fee-block {
    text-align: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .major-summary-card:hover,
  .jalur-row:hover {
    transform: none;
  }
}
</style>
