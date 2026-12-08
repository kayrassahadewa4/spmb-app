<script setup lang="ts">
import { BarChart3, Layers } from 'lucide-vue-next';
import { computed } from 'vue';
import type { AdminDashboardSummary } from '../types/spmb';
import { formatRupiah } from '../utils/formatters';

const props = defineProps<{
  sebaranJalur: AdminDashboardSummary['sebaranJalur'];
  statistik: AdminDashboardSummary['statistik'];
  totalPendaftaran: number;
}>();

const JALUR_PALETTE = ['var(--brand-primary)', '#c2593f', '#7c3aed', '#4338ca', '#8f4e0b'];

function formatCurrencyTotal(amount: number): string {
  if (amount <= 0) return 'Rp 0';
  return formatRupiah(amount);
}

function calcSharePct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

const jalurRows = computed(() =>
  props.sebaranJalur.map((jalur, idx) => ({
    ...jalur,
    color: JALUR_PALETTE[idx % JALUR_PALETTE.length],
    pct: calcSharePct(jalur.totalPendaftar, props.totalPendaftaran),
  })),
);

const topJalur = computed(() => {
  if (jalurRows.value.length === 0) return null;
  return jalurRows.value.reduce(
    (best, cur) => (cur.totalPendaftar > best.totalPendaftar ? cur : best),
    jalurRows.value[0],
  );
});

const activeJalurCount = computed(
  () => props.sebaranJalur.filter((j) => j.isAktif).length,
);

const totalBerkas = computed(() => {
  const b = props.statistik.statusBerkas;
  return b.VALID + b.MENUNGGU + b.DITOLAK;
});

const totalInvoice = computed(() => {
  const p = props.statistik.statusPembayaran;
  return (
    p.LUNAS.jumlah +
    p.MENUNGGU_KONFIRMASI.jumlah +
    p.BELUM_BAYAR.jumlah +
    p.DITOLAK.jumlah
  );
});

const totalKelulusan = computed(() => {
  const k = props.statistik.statusKelulusan;
  return k.LULUS + k.CADANGAN + k.PROSES_SELEKSI + k.TIDAK_LULUS;
});

interface SegmentItem {
  label: string;
  count: number;
  pct: number;
  color: string;
  hint?: string;
}

function buildSegments(
  defs: Array<{ label: string; count: number; color: string; hint?: string }>,
  total: number,
): SegmentItem[] {
  return defs.map((item) => ({
    ...item,
    pct: total > 0 ? Math.round((item.count / total) * 1000) / 10 : 0,
  }));
}

const funnelBlocks = computed(() => {
  const k = props.statistik.statusKelulusan;
  const b = props.statistik.statusBerkas;
  const p = props.statistik.statusPembayaran;
  const n = props.statistik.nilai;

  return [
    {
      key: 'kelulusan',
      title: `Keputusan Kelulusan (${totalKelulusan.value} peserta)`,
      meta:
        n.totalDinilai > 0
          ? `Maks: ${n.nilaiTertinggi.toFixed(1)} · Daftar ulang selesai: ${props.statistik.statusDaftarUlang?.TERKONFIRMASI ?? 0}`
          : 'Penilaian seleksi belum masuk',
      segments: buildSegments(
        [
          { label: 'Lulus', count: k.LULUS, color: '#176648' },
          { label: 'Cadangan', count: k.CADANGAN, color: '#d97706' },
          { label: 'Proses Seleksi', count: k.PROSES_SELEKSI, color: '#1f5573' },
          { label: 'Tidak Lulus', count: k.TIDAK_LULUS, color: '#b91c1c' },
        ],
        totalKelulusan.value,
      ),
    },
    {
      key: 'berkas',
      title: `Validasi Dokumen Unggahan (${totalBerkas.value} berkas)`,
      meta: `${calcSharePct(b.VALID, totalBerkas.value)}% tervalidasi`,
      segments: buildSegments(
        [
          { label: 'Valid', count: b.VALID, color: 'var(--brand-primary)' },
          { label: 'Menunggu', count: b.MENUNGGU, color: '#d97706' },
          { label: 'Ditolak', count: b.DITOLAK, color: '#b91c1c' },
        ],
        totalBerkas.value,
      ),
    },
    {
      key: 'pembayaran',
      title: `Status Invoice Pembayaran (${totalInvoice.value} tagihan)`,
      meta: `Tertunda: ${formatCurrencyTotal(p.MENUNGGU_KONFIRMASI.nominal)}`,
      segments: buildSegments(
        [
          {
            label: 'Lunas',
            count: p.LUNAS.jumlah,
            color: '#176648',
            hint: formatCurrencyTotal(p.LUNAS.nominal),
          },
          {
            label: 'Menunggu',
            count: p.MENUNGGU_KONFIRMASI.jumlah,
            color: '#c2593f',
            hint: formatCurrencyTotal(p.MENUNGGU_KONFIRMASI.nominal),
          },
          {
            label: 'Belum Bayar',
            count: p.BELUM_BAYAR.jumlah,
            color: '#64748b',
            hint: formatCurrencyTotal(p.BELUM_BAYAR.nominal),
          },
          { label: 'Ditolak', count: p.DITOLAK.jumlah, color: '#b91c1c' },
        ],
        totalInvoice.value,
      ),
    },
  ];
});
</script>

<template>
  <div class="pipeline-stats-grid mt-6">
    <article class="card analytics-card">
      <div class="card-top">
        <div class="title-group">
          <span class="title-icon" aria-hidden="true">
            <Layers :size="18" />
          </span>
          <div>
            <h2>Peminat per Jalur Seleksi</h2>
            <p class="text-xs text-muted">
              Distribusi pendaftar pada {{ sebaranJalur.length }} gelombang/jalur
            </p>
          </div>
        </div>
        <span class="pill-badge pill-badge--primary tabular">
          {{ activeJalurCount }}/{{ sebaranJalur.length }} Jalur Aktif
        </span>
      </div>

      <p v-if="jalurRows.length === 0" class="text-sm text-muted">
        Belum ada jalur seleksi yang dikonfigurasi.
      </p>

      <ul v-else class="jalur-bars-list" role="list">
        <li v-for="jalur in jalurRows" :key="jalur.id" class="jalur-bar-item">
          <div class="jalur-bar-head">
            <div class="jalur-label-wrap">
              <strong>{{ jalur.namaJalur }}</strong>
              <span class="fee-tag tabular">{{ formatRupiah(jalur.biayaPendaftaran) }}</span>
              <span
                class="status-dot-tag"
                :class="jalur.isAktif ? 'is-open' : 'is-closed'"
              >
                {{ jalur.isAktif ? 'Aktif' : 'Tutup' }}
              </span>
            </div>
            <span class="jalur-count tabular">
              <strong>{{ jalur.totalPendaftar }}</strong>
              <span class="text-muted text-xs">({{ jalur.pct }}%)</span>
            </span>
          </div>
          <div class="jalur-track" aria-hidden="true">
            <div
              class="jalur-fill"
              :style="{
                '--bar-pct': `${jalur.pct}%`,
                '--bar-color': jalur.color,
              }"
            ></div>
          </div>
        </li>
      </ul>

      <div v-if="topJalur" class="card-footer-note">
        <span class="text-xs text-muted">Jalur paling diminati saat ini:</span>
        <strong class="text-xs">
          {{ topJalur.namaJalur }} ({{ topJalur.totalPendaftar }} pendaftar · {{ topJalur.pct }}%)
        </strong>
      </div>
    </article>

    <article class="card analytics-card">
      <div class="card-top">
        <div class="title-group">
          <span class="title-icon icon-success" aria-hidden="true">
            <BarChart3 :size="18" />
          </span>
          <div>
            <h2>Statistik Berkas, Kelulusan &amp; Keuangan</h2>
            <p class="text-xs text-muted">
              Rekap kesiapan dokumen, hasil seleksi, dan status tagihan
            </p>
          </div>
        </div>

        <span
          v-if="statistik.nilai.totalDinilai > 0"
          class="pill-badge pill-badge--info tabular"
        >
          Rata Nilai: {{ statistik.nilai.rataRataNilaiAkhir.toFixed(1) }}
        </span>
        <span v-else class="pill-badge pill-badge--neutral">Belum ada nilai akhir</span>
      </div>

      <div class="funnel-stack">
        <div v-for="block in funnelBlocks" :key="block.key" class="funnel-block">
          <div class="funnel-head">
            <span class="funnel-title">{{ block.title }}</span>
            <span class="text-xs text-muted tabular">{{ block.meta }}</span>
          </div>
          <div class="stacked-bar" aria-hidden="true">
            <span
              v-for="seg in block.segments"
              v-show="seg.count > 0"
              :key="seg.label"
              class="stacked-seg"
              :style="{ '--seg-pct': `${seg.pct}%`, '--seg-color': seg.color }"
            ></span>
          </div>
          <ul class="pill-breakdown" role="list">
            <li v-for="seg in block.segments" :key="seg.label" class="mini-pill tabular">
              <span class="dot" :style="{ '--seg-color': seg.color }" aria-hidden="true"></span>
              <span>{{ seg.label }}:</span>
              <strong>{{ seg.count }}</strong>
              <span v-if="seg.hint" class="text-muted">({{ seg.hint }})</span>
            </li>
          </ul>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.pipeline-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}

@media (max-width: 960px) {
  .pipeline-stats-grid {
    grid-template-columns: 1fr;
  }
}

.analytics-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-inline-size: 0;
  content-visibility: auto;
  contain-intrinsic-size: auto 340px;
}

@supports not (content-visibility: auto) {
  .analytics-card {
    contain: layout style paint;
  }
}

.card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-inline-size: 0;
}

.title-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 38px;
  block-size: 38px;
  border-radius: var(--radius-md);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  flex-shrink: 0;
}

.title-icon.icon-success {
  background-color: var(--status-success-bg);
  color: var(--status-success-fg);
}

.jalur-bars-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.jalur-bar-item {
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}

.jalur-bar-head {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.84rem;
}

.jalur-label-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.45rem;
  min-inline-size: 0;
}

.fee-tag {
  font-size: 0.74rem;
  font-weight: 600;
  padding: 0.1rem 0.48rem;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  color: var(--text-secondary);
}

.status-dot-tag {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
}

.status-dot-tag.is-open {
  background-color: var(--status-success-bg);
  color: var(--status-success-fg);
}

.status-dot-tag.is-closed {
  background-color: var(--status-neutral-bg);
  color: var(--status-neutral-fg);
}

.jalur-count {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  flex-shrink: 0;
  white-space: nowrap;
}

.jalur-track {
  inline-size: 100%;
  block-size: 9px;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.jalur-fill {
  block-size: 100%;
  inline-size: var(--bar-pct, 0%);
  border-radius: 999px;
  background-color: var(--bar-color, var(--brand-primary));
  transition: inline-size 0.25s ease;
}

.card-footer-note {
  margin-block-start: auto;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid var(--border-color);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}

.funnel-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.funnel-block {
  display: flex;
  flex-direction: column;
  gap: 0.42rem;
}

.funnel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}

.funnel-title {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stacked-bar {
  display: flex;
  gap: 2px;
  inline-size: 100%;
  block-size: 10px;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.stacked-seg {
  block-size: 100%;
  inline-size: var(--seg-pct, 0%);
  background-color: var(--seg-color);
  min-inline-size: 4px;
}

.pill-breakdown {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.85rem;
}

.mini-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
  font-size: 0.76rem;
  color: var(--text-secondary);
}

.dot {
  inline-size: 8px;
  block-size: 8px;
  border-radius: 999px;
  background-color: var(--seg-color);
  flex-shrink: 0;
}

@media (prefers-reduced-motion: reduce) {
  .jalur-fill {
    transition: none;
  }
}
</style>
