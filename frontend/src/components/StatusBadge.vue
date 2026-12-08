<script setup lang="ts">
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
} from 'lucide-vue-next';
import { computed } from 'vue';
import {
  formatStatusBayar,
  formatStatusBerkas,
  formatStatusDaftarUlang,
  formatStatusKelulusan,
  formatStatusPendaftaran,
} from '../utils/formatters';

const props = defineProps<{
  status: string;
  kind?: 'pendaftaran' | 'kelulusan' | 'daftarUlang' | 'berkas' | 'bayar' | 'boolean';
  trueLabel?: string;
  falseLabel?: string;
}>();

const config = computed(() => {
  const s = props.status;

  if (props.kind === 'boolean') {
    const active = s === 'true' || s === 'AKTIF';
    return {
      variant: active ? 'success' : 'neutral',
      label: active ? props.trueLabel || 'Aktif' : props.falseLabel || 'Nonaktif',
      icon: active ? CheckCircle2 : Clock,
    };
  }

  let label = s;
  if (props.kind === 'pendaftaran') label = formatStatusPendaftaran(s);
  else if (props.kind === 'kelulusan') label = formatStatusKelulusan(s);
  else if (props.kind === 'daftarUlang') label = formatStatusDaftarUlang(s);
  else if (props.kind === 'berkas') label = formatStatusBerkas(s);
  else if (props.kind === 'bayar') label = formatStatusBayar(s);

  if (['TERVERIFIKASI', 'LULUS', 'VALID', 'LUNAS', 'TERKONFIRMASI'].includes(s)) {
    return { variant: 'success', label, icon: CheckCircle2 };
  }
  if (['PERLU_REVISI', 'CADANGAN', 'MENUNGGU_KONFIRMASI', 'BELUM_DAFTAR_ULANG'].includes(s)) {
    return { variant: 'warn', label, icon: AlertTriangle };
  }
  if (['DITOLAK', 'GAGAL', 'TIDAK_LULUS', 'MENGUNDURKAN_DIRI'].includes(s)) {
    return { variant: 'danger', label, icon: XCircle };
  }
  if (['MENUNGGU_VERIFIKASI', 'MENUNGGU', 'PROSES_SELEKSI'].includes(s)) {
    return { variant: 'info', label, icon: Clock };
  }
  return { variant: 'neutral', label, icon: FileEdit };
});
</script>

<template>
  <span class="status-badge" :class="`badge-${config.variant}`">
    <component :is="config.icon" :size="14" aria-hidden="true" />
    <span>{{ config.label }}</span>
  </span>
</template>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
  border: 1px solid transparent;
}

.badge-success {
  background-color: var(--status-success-bg);
  color: var(--status-success-fg);
  border-color: color-mix(in oklab, var(--status-success-fg) 25%, transparent);
}

.badge-warn {
  background-color: var(--status-warn-bg);
  color: var(--status-warn-fg);
  border-color: color-mix(in oklab, var(--status-warn-fg) 25%, transparent);
}

.badge-danger {
  background-color: var(--status-danger-bg);
  color: var(--status-danger-fg);
  border-color: color-mix(in oklab, var(--status-danger-fg) 25%, transparent);
}

.badge-info {
  background-color: var(--status-info-bg);
  color: var(--status-info-fg);
  border-color: color-mix(in oklab, var(--status-info-fg) 25%, transparent);
}

.badge-neutral {
  background-color: var(--status-neutral-bg);
  color: var(--status-neutral-fg);
  border-color: color-mix(in oklab, var(--status-neutral-fg) 22%, transparent);
}
</style>
