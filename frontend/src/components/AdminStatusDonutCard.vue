<script setup lang="ts">
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  PieChart,
  XCircle,
} from 'lucide-vue-next';
import { computed, ref, useId } from 'vue';
import type { AdminDashboardSummary, StatusPendaftaran } from '../types/spmb';
import { formatStatusPendaftaran } from '../utils/formatters';

const props = defineProps<{
  statusPendaftaran: AdminDashboardSummary['statistik']['statusPendaftaran'];
  totalPendaftaran: number;
}>();

const hoveredStatus = ref<StatusPendaftaran | null>(null);
const uid = useId();
const titleId = `donut-title-${uid}`;

interface StatusSegmentConfig {
  key: StatusPendaftaran;
  shortCenterLabel: string;
  color: string;
  icon: typeof CheckCircle2;
}

const STATUS_CONFIG: StatusSegmentConfig[] = [
  {
    key: 'TERVERIFIKASI',
    shortCenterLabel: 'Terverifikasi',
    color: 'var(--brand-primary)',
    icon: CheckCircle2,
  },
  {
    key: 'MENUNGGU_VERIFIKASI',
    shortCenterLabel: 'Menunggu',
    color: '#c2593f',
    icon: Clock,
  },
  {
    key: 'PERLU_REVISI',
    shortCenterLabel: 'Perlu Revisi',
    color: '#d97706',
    icon: AlertTriangle,
  },
  {
    key: 'DRAFT',
    shortCenterLabel: 'Draf',
    color: '#64748b',
    icon: FileEdit,
  },
  {
    key: 'DITOLAK',
    shortCenterLabel: 'Ditolak',
    color: '#b91c1c',
    icon: XCircle,
  },
];

const RADIUS = 58;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const items = computed(() => {
  const total = props.totalPendaftaran;
  const nonZeroCount = STATUS_CONFIG.filter(
    (c) => (props.statusPendaftaran[c.key] ?? 0) > 0,
  ).length;
  const gap = nonZeroCount > 1 ? 4 : 0;

  let offsetAccumulator = 0;
  return STATUS_CONFIG.map((cfg) => {
    const count = props.statusPendaftaran[cfg.key] ?? 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const rawLen = total > 0 ? (count / total) * CIRCUMFERENCE : 0;
    const dashLen = count > 0 ? Math.max(2, rawLen - gap) : 0;
    const dashOffset = -offsetAccumulator;
    if (count > 0) {
      offsetAccumulator += rawLen;
    }

    return {
      key: cfg.key,
      label: formatStatusPendaftaran(cfg.key),
      shortCenterLabel: cfg.shortCenterLabel,
      color: cfg.color,
      icon: cfg.icon,
      count,
      pct,
      dashArray: `${dashLen.toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`,
      dashOffset: dashOffset.toFixed(2),
    };
  });
});

const terverifikasiPct = computed(() => {
  if (props.totalPendaftaran <= 0) return 0;
  return Math.round(
    ((props.statusPendaftaran.TERVERIFIKASI ?? 0) / props.totalPendaftaran) *
      100,
  );
});

const centerStat = computed(() => {
  if (hoveredStatus.value) {
    const match = items.value.find((i) => i.key === hoveredStatus.value);
    if (match) {
      return {
        value: `${match.pct}%`,
        caption: `${match.count} ${match.shortCenterLabel}`,
      };
    }
  }
  return {
    value: `${props.totalPendaftaran}`,
    caption: `${terverifikasiPct.value}% Terverifikasi`,
  };
});
</script>

<template>
  <article class="card analytics-card donut-card-shell">
    <div class="card-top">
      <div class="title-group">
        <span class="title-icon" aria-hidden="true">
          <PieChart :size="18" />
        </span>
        <div>
          <h2>Status Berkas &amp; Verifikasi</h2>
          <p class="text-xs text-muted">
            Sebaran tahapan seluruh akun pendaftar aktif
          </p>
        </div>
      </div>

      <span class="pill-badge pill-badge--success tabular">
        {{ terverifikasiPct }}% Terverifikasi
      </span>
    </div>

    <div class="donut-layout" @mouseleave="hoveredStatus = null">
      <figure class="donut-figure">
        <div class="donut-stage">
          <svg
            class="donut-svg"
            viewBox="0 0 152 152"
            width="148"
            height="148"
            role="img"
            :aria-labelledby="titleId"
          >
            <title :id="titleId">
              Distribusi status pendaftaran:
              {{ items.map((i) => `${i.label} ${i.count}`).join(', ') }}
            </title>

            <circle
              cx="76"
              cy="76"
              :r="RADIUS"
              fill="none"
              stroke="var(--bg-subtle)"
              stroke-width="17"
            />

            <circle
              v-for="seg in items"
              v-show="seg.count > 0"
              :key="seg.key"
              cx="76"
              cy="76"
              :r="RADIUS"
              fill="none"
              :stroke="seg.color"
              :stroke-width="hoveredStatus === seg.key ? 20 : 17"
              :stroke-dasharray="seg.dashArray"
              :stroke-dashoffset="seg.dashOffset"
              class="donut-segment"
              :class="{
                'is-dimmed':
                  hoveredStatus !== null && hoveredStatus !== seg.key,
              }"
              @mouseenter="hoveredStatus = seg.key"
            />
          </svg>

          <div class="donut-center" aria-hidden="true">
            <strong class="donut-center-val tabular">{{ centerStat.value }}</strong>
            <span class="donut-center-cap">{{ centerStat.caption }}</span>
          </div>
        </div>
      </figure>

      <ul class="donut-legend" role="list">
        <li v-for="item in items" :key="item.key">
          <button
            type="button"
            class="legend-btn"
            :class="{ 'is-active': hoveredStatus === item.key }"
            @mouseenter="hoveredStatus = item.key"
            @focus="hoveredStatus = item.key"
            @blur="hoveredStatus = null"
          >
            <span class="legend-head">
              <span class="legend-left">
                <span
                  class="legend-icon"
                  :style="{ '--item-color': item.color }"
                  aria-hidden="true"
                >
                  <component :is="item.icon" :size="13" />
                </span>
                <span class="legend-name">{{ item.label }}</span>
              </span>
              <span class="legend-right tabular">
                <strong>{{ item.count }}</strong>
                <span class="legend-pct">{{ item.pct }}%</span>
              </span>
            </span>
            <span class="legend-bar-track" aria-hidden="true">
              <span
                class="legend-bar-fill"
                :style="{
                  '--item-color': item.color,
                  '--bar-pct': `${item.pct}%`,
                }"
              ></span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  </article>
</template>

<style scoped>
.analytics-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-inline-size: 0;
  container: inline-size / donut-panel;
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
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
  flex-shrink: 0;
}

.donut-layout {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 1rem;
  flex: 1;
}

@supports not (container-type: inline-size) {
  @media (min-width: 1280px) {
    .donut-layout {
      flex-direction: row;
      align-items: center;
    }
  }
}

@container donut-panel (min-width: 455px) {
  .donut-layout {
    flex-direction: row;
    align-items: center;
    gap: 1.2rem;
  }
}

.donut-figure {
  margin: 0;
  display: flex;
  justify-content: center;
  flex-shrink: 0;
}

.donut-stage {
  position: relative;
  inline-size: 148px;
  block-size: 148px;
}

.donut-svg {
  display: block;
  inline-size: 148px;
  block-size: 148px;
  transform: rotate(-90deg);
}

.donut-segment {
  transition: stroke-width 0.16s ease, opacity 0.16s ease;
  cursor: pointer;
}

.donut-segment.is-dimmed {
  opacity: 0.3;
}

.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding-inline: 1.55rem;
  pointer-events: none;
}

.donut-center-val {
  font-size: 1.4rem;
  font-weight: 800;
  line-height: 1.1;
  color: var(--text-primary);
}

.donut-center-cap {
  font-size: 0.67rem;
  font-weight: 600;
  color: var(--text-muted);
  margin-block-start: 0.18rem;
  line-height: 1.2;
}

.donut-legend {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  inline-size: 100%;
  min-inline-size: 0;
}

.legend-btn {
  inline-size: 100%;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  padding: 0.34rem 0.5rem;
  text-align: start;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.legend-btn:hover,
.legend-btn.is-active {
  background-color: var(--bg-subtle);
  border-color: var(--border-color);
}

.legend-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.81rem;
}

.legend-left {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  min-inline-size: 0;
}

.legend-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--item-color);
  flex-shrink: 0;
}

.legend-name {
  color: var(--text-primary);
  font-weight: 600;
}

.legend-right {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
  color: var(--text-primary);
}

.legend-pct {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text-muted);
  min-inline-size: 30px;
  text-align: end;
}

.legend-bar-track {
  display: block;
  inline-size: 100%;
  block-size: 5px;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.legend-bar-fill {
  display: block;
  block-size: 100%;
  inline-size: var(--bar-pct, 0%);
  border-radius: 999px;
  background-color: var(--item-color);
  transition: inline-size 0.25s ease;
}

@media (prefers-reduced-motion: reduce) {
  .donut-segment,
  .legend-btn,
  .legend-bar-fill {
    transition: none;
  }
}
</style>
