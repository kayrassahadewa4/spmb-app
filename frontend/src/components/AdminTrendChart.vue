<script setup lang="ts">
import { Calendar, TrendingUp } from 'lucide-vue-next';
import { computed, ref, useId } from 'vue';
import type { AdminDashboardSummary } from '../types/spmb';

const props = defineProps<{
  trenHarian: AdminDashboardSummary['statistik']['trenHarian'];
}>();

const chartMode = ref<'harian' | 'kumulatif'>('harian');
const activeIndex = ref<number | null>(null);

const baseId = useId();
const chartTitleId = `trend-title-${baseId}`;
const chartDescId = `trend-desc-${baseId}`;

const totalPeriode = computed(() =>
  props.trenHarian.reduce((sum, item) => sum + item.jumlah, 0),
);

const peakPoint = computed(() => {
  if (props.trenHarian.length === 0) return null;
  return props.trenHarian.reduce(
    (best, cur) => (cur.jumlah > best.jumlah ? cur : best),
    props.trenHarian[0],
  );
});

const defaultFocusIndex = computed(() => {
  if (props.trenHarian.length === 0) return 0;
  for (let idx = props.trenHarian.length - 1; idx >= 0; idx--) {
    if (props.trenHarian[idx].jumlah > 0) return idx;
  }
  return props.trenHarian.length - 1;
});

const inspectedIndex = computed(() =>
  activeIndex.value !== null ? activeIndex.value : defaultFocusIndex.value,
);

const inspectedPoint = computed(
  () => props.trenHarian[inspectedIndex.value] ?? null,
);

const scaleMax = computed(() => {
  const rawMax = Math.max(
    ...props.trenHarian.map((d) =>
      chartMode.value === 'harian' ? d.jumlah : d.kumulatif,
    ),
    0,
  );
  // Step by multiples of 3 so Y-axis always splits into clean whole integers.
  return Math.max(3, Math.ceil(rawMax / 3) * 3);
});

const yTicks = computed(() => {
  const max = scaleMax.value;
  return [max, Math.round((max * 2) / 3), Math.round(max / 3), 0];
});

const chartPoints = computed(() => {
  const count = props.trenHarian.length;
  const max = scaleMax.value;
  const plotWidth = 560;
  const topY = 12;
  const bottomY = 172;
  const plotHeight = bottomY - topY; // 160px matching CSS track coordinate

  return props.trenHarian.map((item, idx) => {
    const val = chartMode.value === 'harian' ? item.jumlah : item.kumulatif;
    const ratio = max > 0 ? Math.min(1, val / max) : 0;
    const xPct = count > 1 ? ((idx + 0.5) / count) * 100 : 50;
    const x = (xPct / 100) * plotWidth;
    const y = bottomY - ratio * plotHeight;
    return {
      ...item,
      value: val,
      ratio: Math.round(ratio * 10000) / 10000,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    };
  });
});

function buildSmoothLinePath(
  points: Array<{ x: number; y: number }>,
): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const ctrlX = ((p0.x + p1.x) / 2).toFixed(1);
    path += ` C ${ctrlX} ${p0.y}, ${ctrlX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return path;
}

const linePath = computed(() => buildSmoothLinePath(chartPoints.value));

const areaPath = computed(() => {
  const pts = chartPoints.value;
  if (pts.length === 0) return '';
  const line = buildSmoothLinePath(pts);
  const firstX = pts[0].x;
  const lastX = pts[pts.length - 1].x;
  return `${line} L ${lastX} 172 L ${firstX} 172 Z`;
});

const gradientId = `trend-area-grad-${baseId}`;
</script>

<template>
  <article class="card analytics-card trend-card">
    <div class="card-top">
      <div class="title-group">
        <span class="title-icon" aria-hidden="true">
          <TrendingUp :size="18" />
        </span>
        <div>
          <h2>Tren Aktivitas Pendaftaran</h2>
          <p class="text-xs text-muted">
            Pergeseran pendaftar masuk selama {{ trenHarian.length }} hari terakhir
          </p>
        </div>
      </div>

      <div class="mode-toggle" role="group" aria-label="Tampilan grafik pendaftaran">
        <button
          type="button"
          class="mode-btn"
          :class="{ 'is-active': chartMode === 'harian' }"
          :aria-pressed="chartMode === 'harian'"
          @click="chartMode = 'harian'"
        >
          Harian
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ 'is-active': chartMode === 'kumulatif' }"
          :aria-pressed="chartMode === 'kumulatif'"
          @click="chartMode = 'kumulatif'"
        >
          Kumulatif
        </button>
      </div>
    </div>

    <div class="summary-strip">
      <div class="summary-pill">
        <span class="summary-key">Masuk (14 hari)</span>
        <strong class="summary-val tabular">{{ totalPeriode }} pendaftar</strong>
      </div>
      <div v-if="peakPoint" class="summary-pill">
        <span class="summary-key">Puncak Harian</span>
        <strong class="summary-val tabular">
          {{ peakPoint.jumlah }} · {{ peakPoint.label }}
        </strong>
      </div>
      <div v-if="inspectedPoint" class="summary-pill is-highlighted">
        <span class="summary-key">
          <Calendar :size="12" aria-hidden="true" />
          {{ inspectedPoint.label }}
        </span>
        <strong class="summary-val tabular">
          {{ inspectedPoint.jumlah }} baru (Total {{ inspectedPoint.kumulatif }})
        </strong>
      </div>
    </div>

    <figure class="trend-figure">
      <div class="plot-shell">
        <div class="y-axis" aria-hidden="true">
          <span v-for="tick in yTicks" :key="tick" class="y-tick tabular">
            {{ tick }}
          </span>
        </div>

        <div class="plot-area" @mouseleave="activeIndex = null">
          <svg
            class="trend-svg"
            viewBox="0 0 560 180"
            preserveAspectRatio="none"
            role="img"
            :aria-labelledby="chartTitleId"
            :aria-describedby="chartDescId"
          >
            <title :id="chartTitleId">
              Grafik {{ chartMode === 'harian' ? 'pendaftaran harian' : 'akumulasi pendaftaran' }}
              14 hari terakhir
            </title>
            <defs>
              <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="var(--brand-primary)" stop-opacity="0.24" />
                <stop offset="100%" stop-color="var(--brand-primary)" stop-opacity="0.01" />
              </linearGradient>
            </defs>

            <line x1="0" y1="12" x2="560" y2="12" class="grid-line" />
            <line x1="0" y1="65.3" x2="560" y2="65.3" class="grid-line" />
            <line x1="0" y1="118.7" x2="560" y2="118.7" class="grid-line" />
            <line x1="0" y1="172" x2="560" y2="172" class="grid-base-line" />

            <template v-if="chartMode === 'kumulatif' && chartPoints.length > 0">
              <path :d="areaPath" :fill="`url(#${gradientId})`" />
              <path
                :d="linePath"
                fill="none"
                stroke="var(--brand-primary)"
                stroke-width="2.5"
                vector-effect="non-scaling-stroke"
                stroke-linecap="round"
              />
            </template>
          </svg>

          <div
            class="interactive-columns"
            :style="{ '--col-count': chartPoints.length }"
          >
            <button
              v-for="(pt, idx) in chartPoints"
              :key="pt.tanggal"
              type="button"
              class="col-trigger"
              :class="{
                'is-selected': idx === inspectedIndex,
                'has-value': pt.value > 0,
              }"
              :aria-label="`${pt.label}: ${pt.jumlah} pendaftaran baru, total kumulatif ${pt.kumulatif}`"
              @mouseenter="activeIndex = idx"
              @focus="activeIndex = idx"
              @click="activeIndex = idx"
            >
              <span class="col-track" aria-hidden="true">
                <span
                  v-if="chartMode === 'harian'"
                  class="bar-pillar"
                  :style="{ '--ratio': pt.ratio }"
                ></span>
                <span
                  v-else
                  class="line-marker"
                  :style="{ '--ratio': pt.ratio }"
                ></span>
              </span>
              <span
                class="x-tick"
                :class="{
                  'is-desktop-label': idx % 2 === 1,
                  'is-mobile-label': (idx - 1) % 4 === 0,
                }"
              >
                {{ pt.label }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <figcaption :id="chartDescId" class="visually-hidden">
        Menampilkan jumlah pendaftar masuk harian dan total kumulatif dalam 14 hari terakhir.
        Total masuk selama periode ini {{ totalPeriode }} pendaftaran.
      </figcaption>
    </figure>

    <details class="chart-alt-details">
      <summary class="text-xs font-semibold text-muted">
        Lihat tabel rincian harian (14 hari terakhir)
      </summary>
      <div class="alt-table-scroll mt-2">
        <table class="compact-data-table">
          <caption>Rincian Harian Aktivitas Pendaftaran SPMB</caption>
          <thead>
            <tr>
              <th scope="col">Tanggal</th>
              <th scope="col" class="num-col">Baru</th>
              <th scope="col" class="num-col">Kumulatif</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pt in trenHarian" :key="pt.tanggal">
              <th scope="row">{{ pt.label }} ({{ pt.tanggal }})</th>
              <td class="tabular num-col">{{ pt.jumlah }}</td>
              <td class="tabular num-col">{{ pt.kumulatif }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </article>
</template>

<style scoped>
.analytics-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-inline-size: 0;
  content-visibility: auto;
  contain-intrinsic-size: auto 360px;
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

.mode-toggle {
  display: inline-flex;
  padding: 3px;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  gap: 2px;
}

.mode-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.34rem 0.75rem;
  border-radius: calc(var(--radius-md) - 3px);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.mode-btn.is-active {
  background-color: var(--bg-surface);
  color: var(--brand-primary);
  box-shadow: var(--shadow-sm);
}

.summary-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.summary-pill {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.42rem 0.72rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  font-size: 0.78rem;
}

.summary-pill.is-highlighted {
  margin-inline-start: auto;
  background-color: var(--brand-primary-soft);
  border-color: color-mix(in oklab, var(--brand-primary) 26%, transparent);
}

.summary-key {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--text-muted);
  font-weight: 600;
}

.summary-pill.is-highlighted .summary-key {
  color: var(--brand-primary);
}

.summary-val {
  color: var(--text-primary);
  font-weight: 700;
}

.trend-figure {
  margin: 0;
  container-type: inline-size;
}

.plot-shell {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 0.5rem;
  align-items: stretch;
}

.y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
  padding-block: 5px 30px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text-muted);
}

.plot-area {
  position: relative;
  min-inline-size: 0;
  block-size: 204px;
}

.trend-svg {
  display: block;
  inline-size: 100%;
  block-size: 180px;
}

.grid-line {
  stroke: var(--border-color);
  stroke-width: 1;
  stroke-dasharray: 4 4;
  vector-effect: non-scaling-stroke;
}

.grid-base-line {
  stroke: var(--border-control);
  stroke-width: 1;
  opacity: 0.45;
  vector-effect: non-scaling-stroke;
}

.interactive-columns {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(var(--col-count, 14), minmax(0, 1fr));
}

.col-trigger {
  position: relative;
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  border-radius: var(--radius-sm);
}

.col-trigger:hover,
.col-trigger:focus-visible,
.col-trigger.is-selected {
  background-color: color-mix(in oklab, var(--brand-primary) 5%, transparent);
}

.col-track {
  position: relative;
  inline-size: 100%;
  block-size: 172px;
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar-pillar {
  inline-size: clamp(10px, 56%, 24px);
  block-size: max(calc(var(--ratio, 0) * 160px), 4px);
  border-radius: 6px 6px 2px 2px;
  background-color: var(--border-color);
  transition: block-size 0.25s ease, background-color 0.15s ease;
}

.col-trigger.has-value .bar-pillar {
  background-color: color-mix(in oklab, var(--brand-primary) 82%, white);
}

.col-trigger.is-selected .bar-pillar {
  background-color: var(--brand-accent);
}

.line-marker {
  position: absolute;
  inset-block-end: calc(var(--ratio, 0) * 160px);
  inset-inline-start: 50%;
  transform: translate(-50%, 50%);
  inline-size: 9px;
  block-size: 9px;
  border-radius: 999px;
  background-color: var(--bg-surface);
  border: 2.5px solid var(--brand-primary);
  opacity: 0;
  transition: opacity 0.15s ease, transform 0.15s ease, border-color 0.15s ease;
}

.col-trigger.has-value .line-marker,
.col-trigger:hover .line-marker,
.col-trigger:focus-visible .line-marker {
  opacity: 1;
}

.col-trigger.is-selected .line-marker {
  opacity: 1;
  border-color: var(--brand-accent);
  transform: translate(-50%, 50%) scale(1.25);
}

.x-tick {
  display: none;
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
  block-size: 30px;
  align-items: center;
  justify-content: center;
}

.x-tick.is-desktop-label {
  display: flex;
}

.col-trigger.is-selected .x-tick {
  color: var(--brand-primary);
  font-weight: 700;
}

@container (max-width: 480px) {
  .x-tick.is-desktop-label {
    display: none;
  }

  .x-tick.is-mobile-label {
    display: flex;
  }
}

.chart-alt-details {
  border-block-start: 1px solid var(--border-color);
  padding-block-start: 0.65rem;
}

.chart-alt-details summary {
  cursor: pointer;
  user-select: none;
}

.alt-table-scroll {
  overflow-x: auto;
  max-block-size: 260px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
}

.compact-data-table {
  inline-size: 100%;
  border-collapse: collapse;
  text-align: start;
  font-size: 0.81rem;
}

.compact-data-table caption {
  padding: 0.55rem 0.75rem;
  font-weight: 700;
  font-size: 0.8rem;
  text-align: start;
  background-color: var(--bg-subtle);
  border-block-end: 1px solid var(--border-color);
}

.compact-data-table th,
.compact-data-table td {
  padding: 0.45rem 0.75rem;
  border-block-end: 1px solid var(--border-color);
}

.compact-data-table thead th {
  position: sticky;
  inset-block-start: 0;
  background-color: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.compact-data-table tbody th {
  font-weight: 600;
  color: var(--text-primary);
}

.compact-data-table .num-col {
  text-align: end;
}

@media (prefers-reduced-motion: reduce) {
  .bar-pillar,
  .line-marker,
  .mode-btn {
    transition: none;
  }
}
</style>
