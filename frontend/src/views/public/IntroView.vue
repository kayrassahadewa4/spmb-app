<script setup lang="ts">
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  CreditCard,
  FileCheck2,
  FileText,
  GraduationCap,
  HeartPulse,
  Layers,
  LogIn,
  Palette,
  Route,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-vue-next';
import { computed, ref } from 'vue';
import SchoolLogo from '../../components/SchoolLogo.vue';
import { useAuthStore } from '../../stores/auth';

const authStore = useAuthStore();
const activePreviewRole = ref<'pendaftar' | 'admin'>('pendaftar');

const portalTarget = computed(() => {
  if (!authStore.isAuthenticated) return '/login';
  return authStore.isAdmin ? '/admin' : '/pendaftar';
});

const rolePreviews = {
  pendaftar: {
    subtitle: 'Alur digital terstruktur bagi Calon Murid Baru & Orang Tua',
    items: [
      {
        icon: UserCheck,
        title: 'Biodata & Riwayat SMP/MTs',
        desc: 'Isi NIK, NISN, asal sekolah SMP/MTs, serta identitas orang tua secara aman.',
      },
      {
        icon: Route,
        title: 'Pilihan Jalur & Jurusan SMK',
        desc: 'Pilih 4 jurusan SMK favorit serta jalur seleksi termasuk Beasiswa PIP gratis.',
      },
      {
        icon: FileText,
        title: 'Unggah Berkas & Invoice',
        desc: 'Unggah dokumen persyaratan digital dan pantau status pembayaran invoice.',
      },
      {
        icon: Award,
        title: 'Kartu Peserta & Hasil Seleksi',
        desc: 'Cetak kartu ujian resmi dan lihat perincian nilai hingga status kelulusan.',
      },
    ],
  },
  admin: {
    subtitle: 'Ruang kendali panitia seleksi SMK Tunas Media',
    items: [
      {
        icon: FileCheck2,
        title: 'Verifikasi Berkas Pendaftar',
        desc: 'Periksa keabsahan dokumen siswa serta kirim catatan revisi bila diperlukan.',
      },
      {
        icon: CreditCard,
        title: 'Validasi Pembayaran Daring',
        desc: 'Konfirmasi bukti pembayaran pendaftaran beserta rekap pemasukan otomatis.',
      },
      {
        icon: Users,
        title: 'Penilaian Seleksi & Kelulusan',
        desc: 'Hitung bobot nilai rapor, CBT, wawancara, lalu tetapkan hasil kelulusan.',
      },
      {
        icon: Layers,
        title: 'Manajemen Jurusan & Jalur',
        desc: 'Kelola kuota daya tampung per konsentrasi keahlian dan jadwal gelombang.',
      },
    ],
  },
};

const jurusanPills = [
  { code: 'PPLG', name: 'Pengembangan Perangkat Lunak & Gim', icon: Code2, tone: 'teal' },
  { code: 'DKV', name: 'Desain Komunikasi Visual', icon: Palette, tone: 'terracotta' },
  { code: 'MPLB', name: 'Manajemen Perkantoran & Layanan Bisnis', icon: Briefcase, tone: 'teal' },
  { code: 'LPKC', name: 'Layanan Penunjang Keperawatan & Caregiving', icon: HeartPulse, tone: 'terracotta' },
];
</script>

<template>
  <div class="welcome-root surface-dotted">
    <a href="#main-content" class="skip-link visually-hidden">Langsung ke konten utama</a>

    <header class="welcome-topbar">
      <div class="site-container topbar-inner">
        <div class="brand-lockup">
          <SchoolLogo :size="44" />
          <div>
            <strong class="brand-name">SPMB SMK Tunas Media</strong>
            <span class="brand-tag">Sistem Penerimaan Murid Baru · TA 2026/2027</span>
          </div>
        </div>

        <div class="topbar-actions">
          <router-link :to="portalTarget" class="btn btn-secondary btn-sm">
            <LogIn :size="15" aria-hidden="true" />
            {{ authStore.isAuthenticated ? 'Buka Portal Saya' : 'Masuk Portal' }}
          </router-link>
        </div>
      </div>
    </header>

    <main id="main-content" class="welcome-main" tabindex="-1">
      <div class="site-container welcome-stage">
        <div class="welcome-grid">
          <div class="welcome-copy">
            <span class="page-banner-kicker">
              <Sparkles :size="14" aria-hidden="true" />
              Portal Resmi Pendaftaran SMK Tunas Media
            </span>
            <h1>
              Selamat Datang di Aplikasi
              <span class="headline-accent">SPMB SMK Tunas Media</span>
            </h1>
            <p class="welcome-lead">
              Aplikasi web terintegrasi untuk mengelola seluruh tahapan Penerimaan Murid Baru
              lulusan SMP/MTs secara daring—mulai dari informasi kuota jurusan dan jalur seleksi,
              pengisian biodata, unggah berkas persyaratan, konfirmasi invoice, hingga pengumuman
              kelulusan resmi.
            </p>

            <ul class="welcome-highlights" role="list">
              <li>
                <CheckCircle2 :size="16" aria-hidden="true" />
                Informasi daya tampung &amp; jadwal jalur seleksi terbuka secara real-time
              </li>
              <li>
                <CheckCircle2 :size="16" aria-hidden="true" />
                Enam tahapan pendaftaran ringkas yang mudah dipantau langsung dari rumah
              </li>
              <li>
                <CheckCircle2 :size="16" aria-hidden="true" />
                Terhubung langsung antara akun Calon Murid dan tim Panitia Sekolah
              </li>
            </ul>

            <div class="welcome-cta-row">
              <router-link to="/beranda" class="btn btn-primary btn-cta-start">
                Mulai Pendaftaran Baru
                <ArrowRight :size="19" aria-hidden="true" />
              </router-link>
              <router-link :to="portalTarget" class="btn btn-secondary">
                {{ authStore.isAuthenticated ? 'Masuk ke Dashboard' : 'Sudah Punya Akun? Masuk' }}
              </router-link>
            </div>
            <p class="text-xs text-muted mt-3">
              Klik <strong>Mulai Pendaftaran Baru</strong> untuk masuk ke halaman Beranda aplikasi
              dan meninjau detail jurusan, jadwal seleksi, serta formulir pembuatan akun.
            </p>
          </div>

          <aside class="preview-card card" aria-label="Ringkasan Kemampuan Aplikasi">
            <div class="preview-banner">
              <div>
                <span class="preview-eyebrow">GAMBARAN MODUL APLIKASI</span>
                <h2>Fitur untuk Pendaftar &amp; Panitia</h2>
              </div>
              <GraduationCap :size="24" aria-hidden="true" />
            </div>

            <div class="preview-body">
              <div class="role-tabs" role="tablist" aria-label="Pratinjau Peran Pengguna">
                <button
                  type="button"
                  role="tab"
                  class="role-tab"
                  :class="{ 'is-selected': activePreviewRole === 'pendaftar' }"
                  :aria-selected="activePreviewRole === 'pendaftar'"
                  @click="activePreviewRole = 'pendaftar'"
                >
                  Calon Murid (Pendaftar)
                </button>
                <button
                  type="button"
                  role="tab"
                  class="role-tab"
                  :class="{ 'is-selected': activePreviewRole === 'admin' }"
                  :aria-selected="activePreviewRole === 'admin'"
                  @click="activePreviewRole = 'admin'"
                >
                  Panitia Sekolah (Admin)
                </button>
              </div>

              <p class="text-sm text-muted">
                {{ rolePreviews[activePreviewRole].subtitle }}
              </p>

              <ul class="feature-list" role="list">
                <li
                  v-for="item in rolePreviews[activePreviewRole].items"
                  :key="item.title"
                  class="feature-item"
                >
                  <span class="feature-icon" aria-hidden="true">
                    <component :is="item.icon" :size="17" />
                  </span>
                  <div>
                    <h3>{{ item.title }}</h3>
                    <p class="text-xs text-muted">{{ item.desc }}</p>
                  </div>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        <section class="majors-strip mt-6" aria-label="Konsentrasi Keahlian SMK Tunas Media">
          <p class="strip-label">4 Konsentrasi Keahlian Tersedia di SMK Tunas Media</p>
          <div class="pills-grid">
            <div
              v-for="item in jurusanPills"
              :key="item.code"
              class="major-pill card"
              :class="`tone-${item.tone}`"
            >
              <span class="pill-icon" aria-hidden="true">
                <component :is="item.icon" :size="18" />
              </span>
              <div>
                <span class="pill-code mono">{{ item.code }}</span>
                <p class="pill-name">{{ item.name }}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>

    <footer class="welcome-footer">
      <div class="site-container footer-row">
        <span class="text-xs text-muted">
          &copy; 2026 Kayra Sahadewa · SMK Tunas Media · Portal Resmi PPDB TA 2026/2027
        </span>
        <span class="text-xs text-muted">
          Halaman Pembuka Sistem · Tekan "Mulai Pendaftaran Baru" untuk Masuk ke Beranda
        </span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.welcome-root {
  min-block-size: 100dvh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-canvas);
}

.welcome-topbar {
  border-block-end: 1px solid var(--border-color);
  background-color: color-mix(in oklab, var(--bg-surface) 97%, transparent);
}

.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-block-size: 68px;
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 0.72rem;
}

.brand-name {
  display: block;
  font-size: 1.02rem;
  letter-spacing: -0.015em;
}

.brand-tag {
  display: block;
  font-size: 0.74rem;
  color: var(--text-muted);
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.welcome-main {
  flex: 1;
  display: flex;
  align-items: center;
  padding-block: clamp(2rem, 4vw, 3.25rem);
}

.welcome-main:focus {
  outline: none;
}

.welcome-stage {
  inline-size: 100%;
}

.welcome-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.95fr;
  gap: 2.35rem;
  align-items: center;
}

.welcome-copy h1 {
  font-size: clamp(1.95rem, 1.4rem + 2.15vw, 2.95rem);
  line-height: 1.13;
  margin-block-end: 1rem;
}

.headline-accent {
  color: var(--brand-primary);
}

.welcome-lead {
  font-size: 1.02rem;
  color: var(--text-secondary);
  margin-block-end: 1.35rem;
}

.welcome-highlights {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.62rem;
  margin-block-end: 1.65rem;
}

.welcome-highlights li {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--text-primary);
}

.welcome-highlights svg {
  color: var(--brand-primary);
  margin-block-start: 0.18rem;
  flex-shrink: 0;
}

.welcome-cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
}

.btn-cta-start {
  padding-inline: 1.65rem;
  min-block-size: 48px;
  font-size: 0.99rem;
  background: linear-gradient(135deg var(--in-oklch), var(--brand-primary), #7c3aed);
  box-shadow: 0 8px 20px color-mix(in oklab, var(--brand-primary) 26%, transparent);
}

.preview-card {
  padding: 0;
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

.preview-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1.05rem 1.35rem;
  background: linear-gradient(135deg var(--in-oklch), var(--brand-primary), #7c3aed);
  color: #ffffff;
}

.preview-eyebrow {
  display: block;
  font-size: 0.69rem;
  letter-spacing: 0.08em;
  font-weight: 700;
  opacity: 0.85;
}

.preview-banner h2 {
  font-size: 1.02rem;
  margin-block-start: 0.15rem;
}

.preview-body {
  padding: 1.2rem 1.35rem 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.role-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.45rem;
  padding: 0.3rem;
  background-color: var(--bg-subtle);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
}

.role-tab {
  border: 0;
  border-radius: calc(var(--radius-md) - 0.2rem);
  padding: 0.52rem 0.65rem;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.83rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}

.role-tab.is-selected {
  background-color: var(--bg-surface);
  color: var(--brand-primary);
  box-shadow: var(--shadow-sm);
}

.feature-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 0.72rem;
  padding: 0.62rem 0.75rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.feature-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 34px;
  block-size: 34px;
  border-radius: var(--radius-sm);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  flex-shrink: 0;
}

.feature-item h3 {
  font-size: 0.9rem;
  margin-block-end: 0.12rem;
}

.majors-strip {
  padding-block-start: 1.65rem;
  border-block-start: 1px solid var(--border-color);
}

.strip-label {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  margin-block-end: 0.85rem;
}

.pills-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.85rem;
}

.major-pill {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.85rem 0.95rem;
  border-inline-start: 3px solid var(--brand-primary);
}

.major-pill.tone-terracotta {
  border-inline-start-color: var(--brand-accent);
}

.pill-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 34px;
  block-size: 34px;
  border-radius: var(--radius-sm);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  flex-shrink: 0;
}

.tone-terracotta .pill-icon {
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.pill-code {
  display: block;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--brand-primary);
}

.tone-terracotta .pill-code {
  color: var(--brand-accent);
}

.pill-name {
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--text-primary);
}

.welcome-footer {
  border-block-start: 1px solid var(--border-color);
  background-color: var(--bg-surface);
  padding-block: 1rem;
}

.footer-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

@media (max-width: 980px) {
  .welcome-grid {
    grid-template-columns: 1fr;
  }

  .pills-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .pills-grid {
    grid-template-columns: 1fr;
  }
}
</style>
