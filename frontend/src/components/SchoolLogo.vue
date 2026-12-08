<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number;
    alt?: string;
  }>(),
  {
    size: 42,
    alt: '',
  },
);
</script>

<template>
  <span
    class="school-logo-frame"
    :style="{
      '--logo-size': `${size}px`,
    }"
  >
    <img
      src="/logo-smk-tunas-media.png"
      :alt="alt"
      width="100"
      height="99"
      class="school-logo-img"
      decoding="async"
    />
  </span>
</template>

<style scoped>
.school-logo-frame {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: var(--logo-size, 42px);
  block-size: var(--logo-size, 42px);
  padding: 3px;
  border-radius: var(--radius-md);
  background-color: #ffffff;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
}

.school-logo-img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
}
</style>
