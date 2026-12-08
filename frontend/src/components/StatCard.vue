<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'primary' | 'accent' | 'success' | 'warn';
  icon?: Component;
}>();
</script>

<template>
  <article class="stat-card card" :class="`tone-${tone ?? 'primary'}`">
    <div class="stat-top">
      <span class="stat-label">{{ label }}</span>
      <span v-if="icon" class="stat-icon" aria-hidden="true">
        <component :is="icon" :size="19" />
      </span>
    </div>
    <p class="stat-value tabular">{{ value }}</p>
    <p v-if="hint" class="stat-hint">{{ hint }}</p>
  </article>
</template>

<style scoped>
.stat-card {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  min-inline-size: 0;
  padding: 1.2rem 1.25rem;
  container-type: inline-size;
  border-block-start: 3px solid var(--brand-primary);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.stat-card.tone-accent {
  border-block-start-color: var(--brand-accent);
}

.stat-card.tone-success {
  border-block-start-color: var(--status-success-fg);
}

.stat-card.tone-warn {
  border-block-start-color: var(--status-warn-fg);
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  min-inline-size: 0;
}

.stat-label {
  min-inline-size: 0;
  font-size: 0.85rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--text-secondary);
}

.stat-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  inline-size: 38px;
  block-size: 38px;
  border-radius: var(--radius-md);
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
}

@media (prefers-reduced-motion: reduce) {
  .stat-card:hover {
    transform: none;
  }
}

.tone-accent .stat-icon {
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
}

.tone-success .stat-icon {
  background-color: var(--status-success-bg);
  color: var(--status-success-fg);
}

.tone-warn .stat-icon {
  background-color: var(--status-warn-bg);
  color: var(--status-warn-fg);
}

.stat-value {
  font-size: clamp(1.12rem, 8.8cqi, 1.52rem);
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.015em;
  overflow-wrap: anywhere;
  color: var(--text-primary);
}

.stat-hint {
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--text-muted);
}
</style>
