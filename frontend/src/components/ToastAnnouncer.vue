<script setup lang="ts">
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-vue-next';
import { useToastStore } from '../stores/toast';

const toastStore = useToastStore();

function getIcon(type: string) {
  if (type === 'success') return CheckCircle2;
  if (type === 'error') return XCircle;
  if (type === 'warn') return AlertTriangle;
  return Info;
}
</script>

<template>
  <div class="visually-hidden" aria-live="polite" aria-atomic="true">
    {{ toastStore.politeAnnouncement }}
  </div>
  <div class="visually-hidden" aria-live="assertive" aria-atomic="true">
    {{ toastStore.assertiveAnnouncement }}
  </div>

  <aside
    v-if="toastStore.items.length > 0"
    class="toast-stack no-print"
    aria-label="Notifikasi sistem"
  >
    <div
      v-for="item in toastStore.items"
      :key="item.id"
      class="toast-card"
      :class="`toast-${item.type}`"
    >
      <component :is="getIcon(item.type)" :size="18" aria-hidden="true" class="toast-icon" />
      <p class="toast-message">{{ item.message }}</p>
      <button
        type="button"
        class="toast-close"
        aria-label="Tutup notifikasi"
        @click="toastStore.dismiss(item.id)"
      >
        <X :size="16" aria-hidden="true" />
      </button>
    </div>
  </aside>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  inset-block-end: 1.25rem;
  inset-inline-end: 1.25rem;
  z-index: 9000;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  max-inline-size: min(410px, calc(100vw - 2rem));
}

.toast-card {
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
  border-inline-start: 4px solid var(--brand-primary);
  box-shadow: var(--shadow-lg);
}

.toast-success {
  border-inline-start-color: var(--status-success-fg);
}

.toast-error {
  border-inline-start-color: var(--status-danger-fg);
}

.toast-warn {
  border-inline-start-color: var(--status-warn-fg);
}

.toast-icon {
  flex-shrink: 0;
  margin-block-start: 0.1rem;
}

.toast-success .toast-icon {
  color: var(--status-success-fg);
}

.toast-error .toast-icon {
  color: var(--status-danger-fg);
}

.toast-warn .toast-icon {
  color: var(--status-warn-fg);
}

.toast-info .toast-icon {
  color: var(--brand-primary);
}

.toast-message {
  flex: 1;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.4;
}

.toast-close {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0.2rem;
  border-radius: 0.35rem;
}

.toast-close:hover {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}
</style>
