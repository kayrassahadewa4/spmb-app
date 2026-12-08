<script setup lang="ts">
import { ArrowRight, Award, Calendar, CheckCircle2, Route, ShieldCheck } from 'lucide-vue-next';
import { computed, onMounted } from 'vue';
import PageHeroBanner from '../../components/PageHeroBanner.vue';
import { useAuthStore } from '../../stores/auth';
import { usePublicDataStore } from '../../stores/publicData';
import { formatRupiah, formatTanggal } from '../../utils/formatters';

const authStore = useAuthStore();
const publicData = usePublicDataStore();

const actionTarget = computed(() => {
  if (!authStore.isAuthenticated) return '/register';
  return authStore.isAdmin ? '/admin/jalur' : '/pendaftar/daftar';
});

function jalurNote(kode: string): string {
  const upper = kode.toUpperCase();
  if (upper.includes('AFIRMASI') || upper.includes('PIP')) {
    return 'Diperuntukkan bagi calon murid pemegang KIP / KKS / surat rekomendasi kurang mampu. Bebas biaya pendaftaran (Rp 0) dan langsung berstatus lunas.';
  }
  if (upper.includes('PRESTASI')) {
    return 'Bagi lulusan SMP/MTs berprestasi di bidang akademik (nilai rapor unggul) maupun lomba kejuaraan tingkat daerah atau nasional.';
  }
  if (upper.includes('DOMISILI') || upper.includes('ZONASI')) {
    return 'Mempertimbangkan jarak domisili rumah calon peserta didik yang tercatat sah pada Kartu Keluarga terhadap lingkungan SMK Tunas Media.';
  }
  if (upper.includes('REGULER')) {
    return 'Terbuka untuk seluruh lulusan SMP/MTs atau sederajat dari dalam maupun luar rayon melalui seleksi tes minat dan bakat kejuruan.';
  }
  return 'Jalur penerimaan resmi sesuai jadwal gelombang seleksi Tahun Ajaran 2026/2027.';
}

onMounted(() => {
  void publicData.ensureLoaded();
});
</script>

<template>
  <div class="jalur-page">
    <PageHeroBanner>
      <div class="site-container banner-split">
        <div>
          <span class="page-banner-kicker">
            <Route :size="14" aria-hidden="true" />
            Skema Penerimaan &amp; Kalender Seleksi
          </span>
          <h1>Jalur Seleksi &amp; Biaya Pendaftaran</h1>
          <p class="banner-desc mt-2">
            Pilih skema masuk yang paling sesuai dengan jalur prestasi, domisili, beasiswa
            pendidikan PIP, atau pendaftaran reguler SMK Tunas Media.
          </p>
        </div>
        <div class="callout callout-success badge-callout">
          <ShieldCheck :size="20" aria-hidden="true" />
          <div>
            <strong>Transparansi Invoice</strong>
            <p class="text-xs">Tagihan dibuat otomatis setelah pengajuan jurusan disimpan.</p>
          </div>
        </div>
      </div>
    </PageHeroBanner>

    <section class="jalur-body">
      <div class="site-container">
        <p v-if="publicData.loading && publicData.jalurs.length === 0" class="text-muted">
          Memuat daftar jalur seleksi aktif...
        </p>
        <div v-else-if="publicData.jalurs.length === 0" class="card">
          <p class="text-muted">Belum ada jalur seleksi aktif saat ini.</p>
        </div>
        <div v-else class="jalur-cards-grid">
          <article v-for="jalur in publicData.jalurs" :key="jalur.id" class="card jalur-detail-card">
            <div class="jalur-head">
              <span class="code-chip mono">{{ jalur.kodeJalur }}</span>
              <span
                class="fee-pill tabular"
                :class="Number(jalur.biayaPendaftaran) === 0 ? 'is-free' : 'is-paid'"
              >
                {{ Number(jalur.biayaPendaftaran) === 0 ? 'Gratis (Rp 0)' : formatRupiah(jalur.biayaPendaftaran) }}
              </span>
            </div>

            <h2>{{ jalur.namaJalur }}</h2>
            <p class="text-sm text-muted">{{ jalurNote(jalur.kodeJalur) }}</p>

            <dl class="jalur-specs">
              <div>
                <dt><Calendar :size="14" aria-hidden="true" /> Periode Buka</dt>
                <dd>{{ formatTanggal(jalur.tanggalBuka) }} – {{ formatTanggal(jalur.tanggalTutup) }}</dd>
              </div>
              <div>
                <dt><Award :size="14" aria-hidden="true" /> Tahun Ajaran</dt>
                <dd>{{ jalur.tahunAkademik }}</dd>
              </div>
            </dl>

            <div class="jalur-foot">
              <span class="status-note text-xs">
                <CheckCircle2 :size="14" aria-hidden="true" />
                Pendaftaran Aktif
              </span>
              <router-link :to="actionTarget" class="btn btn-primary btn-sm">
                Daftar Jalur Ini
                <ArrowRight :size="15" aria-hidden="true" />
              </router-link>
            </div>
          </article>
        </div>

        <section class="mt-6" aria-labelledby="tabel-jalur-heading">
          <h2 id="tabel-jalur-heading">Ringkasan Jadwal Jalur Seleksi</h2>
          <div class="table-wrapper mt-3">
            <table class="data-table">
              <caption>Jadwal dan Biaya Jalur Seleksi SPMB SMK Tunas Media</caption>
              <thead>
                <tr>
                  <th scope="col">Nama Jalur Seleksi</th>
                  <th scope="col">Kode</th>
                  <th scope="col">Tahun Ajaran</th>
                  <th scope="col">Tanggal Buka</th>
                  <th scope="col">Tanggal Tutup</th>
                  <th scope="col">Biaya Daftar</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="publicData.jalurs.length === 0">
                  <td colspan="6" class="text-muted">Belum ada jalur aktif.</td>
                </tr>
                <tr v-for="jalur in publicData.jalurs" :key="`row-${jalur.id}`">
                  <th scope="row">{{ jalur.namaJalur }}</th>
                  <td data-label="Kode" class="mono">{{ jalur.kodeJalur }}</td>
                  <td data-label="Tahun Ajaran">{{ jalur.tahunAkademik }}</td>
                  <td data-label="Tanggal Buka">{{ formatTanggal(jalur.tanggalBuka) }}</td>
                  <td data-label="Tanggal Tutup">{{ formatTanggal(jalur.tanggalTutup) }}</td>
                  <td data-label="Biaya Daftar" class="tabular">
                    <strong>{{ formatRupiah(jalur.biayaPendaftaran) }}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  </div>
</template>

<style scoped>
.banner-desc {
  max-inline-size: 62ch;
}

.badge-callout {
  max-inline-size: 320px;
}

.jalur-body {
  padding-block: 2.25rem 3.5rem;
}

.jalur-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.2rem;
}

.jalur-detail-card {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  border-block-start: 3px solid var(--brand-primary);
}

.jalur-detail-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.jalur-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.code-chip {
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
  padding: 0.22rem 0.55rem;
  border-radius: 0.35rem;
}

.fee-pill {
  font-size: 0.82rem;
  font-weight: 700;
  padding: 0.24rem 0.65rem;
  border-radius: 999px;
}

.fee-pill.is-free {
  background-color: var(--status-success-bg);
  color: var(--status-success-fg);
}

.fee-pill.is-paid {
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.jalur-specs {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.65rem;
  margin: 0;
  padding: 0.85rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
}

.jalur-specs dt {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.77rem;
  color: var(--text-muted);
}

.jalur-specs dd {
  margin: 0.15rem 0 0;
  font-size: 0.9rem;
  font-weight: 600;
}

.jalur-foot {
  margin-block-start: auto;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.status-note {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--status-success-fg);
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .jalur-detail-card:hover {
    transform: none;
  }
}
</style>
