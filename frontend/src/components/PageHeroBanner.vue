<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'home' | 'subpage';
  }>(),
  {
    variant: 'subpage',
  },
);
</script>

<template>
  <section
    class="page-banner page-hero-banner"
    :class="variant === 'home' ? 'is-home' : 'is-subpage'"
  >
    <img
      src="/hero-beranda-smk.jpg"
      alt=""
      aria-hidden="true"
      width="1024"
      height="768"
      fetchpriority="high"
      decoding="async"
      class="hero-bg-img"
    />
    <div class="hero-scrim" aria-hidden="true"></div>
    <div class="hero-foreground">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.page-hero-banner {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background-color: #241046;
  padding-block: clamp(2.4rem, 4.5vw, 3.7rem);
  border-block-end: 1px solid color-mix(in oklab, var(--brand-primary) 28%, var(--border-color));
}

.page-hero-banner.is-home {
  padding-block: clamp(2.75rem, 5.2vw, 4.35rem);
}

.hero-bg-img {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  max-inline-size: none;
  object-fit: cover;
  object-position: center 30%;
  z-index: 0;
  pointer-events: none;
  user-select: none;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(
      105deg,
      rgba(25, 11, 48, 0.84) 0%,
      rgba(39, 17, 74, 0.66) 44%,
      rgba(52, 22, 98, 0.42) 70%,
      rgba(28, 12, 54, 0.62) 100%
    ),
    linear-gradient(to top, rgba(20, 8, 40, 0.34), transparent 45%);
}

.hero-foreground {
  position: relative;
  z-index: 2;
}

.hero-foreground :deep(h1) {
  color: #ffffff;
  text-wrap: balance;
  text-shadow: 0 2px 16px rgba(15, 6, 32, 0.45);
}

.hero-foreground :deep(.banner-desc) {
  color: rgba(248, 245, 255, 0.94);
  font-size: 0.99rem;
  text-wrap: pretty;
  text-shadow: 0 1px 10px rgba(15, 6, 32, 0.38);
}

.hero-foreground :deep(.page-banner-kicker) {
  background-color: rgba(255, 255, 255, 0.95);
  color: var(--brand-primary-hover);
  border-color: rgba(255, 255, 255, 0.45);
  box-shadow: 0 4px 14px rgba(17, 7, 36, 0.18);
}

.hero-foreground :deep(.card) {
  background-color: rgba(255, 255, 255, 0.97);
  color: var(--text-primary);
  backdrop-filter: blur(10px);
  box-shadow: 0 20px 44px -14px rgba(16, 6, 36, 0.42);
}

.hero-foreground :deep(.callout) {
  backdrop-filter: blur(10px);
  box-shadow: 0 18px 36px -14px rgba(16, 6, 36, 0.42);
}

.hero-foreground :deep(.callout-success) {
  background-color: rgba(230, 245, 238, 0.97);
}

.hero-foreground :deep(.banner-split) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(1.5rem, 3vw, 2.25rem);
}

.hero-foreground :deep(.banner-split > :first-child) {
  flex: 1 1 320px;
  min-inline-size: 0;
}

.hero-foreground :deep(.banner-split > :last-child) {
  flex-shrink: 0;
}

@media (max-width: 960px) {
  .hero-bg-img {
    object-position: center 22%;
  }

  .hero-scrim {
    background: linear-gradient(
      to bottom,
      rgba(25, 11, 48, 0.78) 0%,
      rgba(39, 17, 74, 0.66) 58%,
      rgba(25, 11, 48, 0.8) 100%
    );
  }

  .hero-foreground :deep(.banner-split) {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-foreground :deep(.banner-split > :first-child) {
    flex: 0 1 auto;
  }

  .hero-foreground :deep(.banner-split > :last-child) {
    max-inline-size: 100%;
  }
}
</style>
