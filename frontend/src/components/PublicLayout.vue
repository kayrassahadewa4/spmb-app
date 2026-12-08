<script setup lang="ts">
import {
  ArrowRight,
  Menu,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import SchoolLogo from './SchoolLogo.vue';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const authStore = useAuthStore();
const mobileMenuOpen = ref(false);

const navItems = [
  { to: '/beranda', label: 'Beranda' },
  { to: '/jurusan', label: 'Jurusan SMK' },
  { to: '/jalur', label: 'Jalur Seleksi' },
  { to: '/panduan', label: 'Panduan & FAQ' },
];

const portalTarget = computed(() => {
  if (!authStore.isAuthenticated) return '/login';
  return authStore.isAdmin ? '/admin' : '/pendaftar';
});

function isActiveNav(path: string): boolean {
  return route.path === path;
}

watch(
  () => route.path,
  () => {
    mobileMenuOpen.value = false;
  },
);
</script>

<template>
  <div class="website-shell">
    <a href="#main-content" class="skip-link visually-hidden">Langsung ke konten utama</a>

    <div class="utility-bar" aria-label="Informasi Institusi">
      <div class="site-container utility-inner">
        <span class="utility-item">
          <Sparkles :size="13" aria-hidden="true" />
          SMK Tunas Media · Portal Resmi Penerimaan Peserta Didik Baru
        </span>
        <span class="utility-meta">
          <ShieldCheck :size="13" aria-hidden="true" />
          Tahun Ajaran 2026/2027 · Gelombang Aktif
        </span>
      </div>
    </div>

    <header class="site-header">
      <div class="site-container header-inner">
        <router-link to="/beranda" class="brand-lockup">
          <SchoolLogo :size="44" />
          <span>
            <strong class="brand-name">SPMB SMK Tunas Media</strong>
            <span class="brand-tag">Penerimaan Murid Baru Terpadu</span>
          </span>
        </router-link>

        <nav class="desktop-nav" aria-label="Navigasi Website Utama">
          <ul class="website-nav-list" role="list">
            <li
              v-for="item in navItems"
              :key="item.to"
              :class="{ 'is-active': isActiveNav(item.to) }"
            >
              <router-link
                :to="item.to"
                class="nav-link"
                :aria-current="isActiveNav(item.to) ? 'page' : undefined"
              >
                {{ item.label }}
              </router-link>
            </li>
          </ul>
        </nav>

        <div class="header-actions">
          <template v-if="authStore.isAuthenticated">
            <router-link :to="portalTarget" class="btn btn-primary btn-sm header-desktop-cta">
              Buka Portal Saya
              <ArrowRight :size="16" aria-hidden="true" />
            </router-link>
          </template>
          <template v-else>
            <router-link to="/login" class="btn btn-secondary btn-sm header-desktop-cta">
              Masuk
            </router-link>
            <router-link to="/register" class="btn btn-primary btn-sm header-desktop-cta">
              <UserPlus :size="16" aria-hidden="true" />
              Daftar Akun
            </router-link>
          </template>

          <button
            type="button"
            class="btn btn-secondary btn-sm mobile-nav-toggle"
            aria-controls="mobile-website-menu"
            :aria-expanded="mobileMenuOpen"
            :aria-label="mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <X v-if="mobileMenuOpen" :size="18" aria-hidden="true" />
            <Menu v-else :size="18" aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav
        v-if="mobileMenuOpen"
        id="mobile-website-menu"
        class="mobile-drawer"
        aria-label="Navigasi Seluler"
      >
        <div class="site-container mobile-drawer-inner">
          <ul class="mobile-nav-list" role="list">
            <li v-for="item in navItems" :key="`mob-${item.to}`">
              <router-link
                :to="item.to"
                class="mobile-nav-link"
                :class="{ 'is-active': isActiveNav(item.to) }"
                :aria-current="isActiveNav(item.to) ? 'page' : undefined"
              >
                {{ item.label }}
              </router-link>
            </li>
          </ul>
          <div class="mobile-auth-row">
            <router-link v-if="authStore.isAuthenticated" :to="portalTarget" class="btn btn-primary">
              Buka Portal Saya
              <ArrowRight :size="16" aria-hidden="true" />
            </router-link>
            <template v-else>
              <router-link to="/login" class="btn btn-secondary">Masuk Portal</router-link>
              <router-link to="/register" class="btn btn-primary">
                <UserPlus :size="16" aria-hidden="true" />
                Daftar Akun Baru
              </router-link>
            </template>
          </div>
        </div>
      </nav>
    </header>

    <main id="main-content" class="website-main" tabindex="-1">
      <router-view />
    </main>

    <footer class="website-footer">
      <div class="site-container footer-grid">
        <div class="footer-brand-col">
          <div class="flex items-center gap-2">
            <SchoolLogo :size="34" />
            <strong>SPMB SMK Tunas Media</strong>
          </div>
          <p class="text-sm text-muted mt-2">
            Portal informasi dan Sistem Penerimaan Murid Baru resmi SMK Tunas Media untuk lulusan
            SMP/MTs Tahun Ajaran 2026/2027.
          </p>
        </div>

        <nav class="footer-nav-col" aria-label="Menu Informasi Website">
          <h2 class="footer-heading">Menu Portal</h2>
          <ul role="list">
            <li v-for="item in navItems" :key="`foot-${item.to}`">
              <router-link :to="item.to">{{ item.label }}</router-link>
            </li>
          </ul>
        </nav>

        <div class="footer-nav-col">
          <h2 class="footer-heading">Akses Pengguna</h2>
          <ul role="list">
            <li><router-link to="/login">Masuk Pendaftar / Panitia</router-link></li>
            <li><router-link to="/register">Registrasi Akun Pendaftar Baru</router-link></li>
            <li><router-link to="/beranda">Ringkasan Penerimaan &amp; Kuota</router-link></li>
          </ul>
        </div>
      </div>

      <div class="site-container footer-bottom">
        <p class="text-xs text-muted">
          &copy; 2026 Kayra Sahadewa
        </p>
        <p class="text-xs text-muted">
          PPLG · DKV · MPLB · LPKC
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.website-shell {
  min-block-size: 100dvh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-canvas);
}

.utility-bar {
  background: linear-gradient(90deg var(--in-oklch), var(--brand-primary), #7c3aed);
  color: #ffffff;
  font-size: 0.77rem;
  font-weight: 600;
  padding-block: 0.42rem;
}

.utility-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

.utility-item,
.utility-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.utility-meta {
  opacity: 0.92;
}

.site-header {
  position: sticky;
  inset-block-start: 0;
  z-index: 40;
  view-transition-name: site-header;
  background-color: color-mix(in oklab, var(--bg-surface) 97%, transparent);
  border-block-end: 1px solid var(--border-color);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-block-size: 70px;
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 0.72rem;
  text-decoration: none;
  color: var(--text-primary);
  flex-shrink: 0;
}

.brand-name {
  display: block;
  font-size: 1.02rem;
  letter-spacing: -0.015em;
}

.brand-tag {
  display: block;
  font-size: 0.73rem;
  color: var(--text-muted);
}

.website-nav-list {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.15rem;
  list-style: none;
}

/* CSS Anchor Positioning active nav indicator */
.website-nav-list::before {
  content: '';
  position: absolute;
  position-anchor: --active-website-tab;
  inset-block-start: calc(anchor(bottom) - 2px);
  inset-inline-start: calc(anchor(left) + 0.65rem);
  inset-inline-end: calc(anchor(right) + 0.65rem);
  block-size: 3px;
  border-radius: 999px;
  background-color: var(--brand-primary);
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  .website-nav-list::before {
    transition: inset 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.website-nav-list li.is-active {
  anchor-name: --active-website-tab;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  padding: 0.5rem 0.85rem;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.9rem;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-link:hover {
  background-color: var(--bg-subtle);
  color: var(--brand-primary);
}

.website-nav-list li.is-active .nav-link {
  color: var(--brand-primary);
  font-weight: 700;
}

@supports not (position-anchor: auto) {
  .website-nav-list::before {
    display: none;
  }

  .website-nav-list li.is-active .nav-link {
    border-block-end: 2.5px solid var(--brand-primary);
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.mobile-nav-toggle {
  display: none;
  padding-inline: 0.55rem;
}

.mobile-drawer {
  border-block-start: 1px solid var(--border-color);
  background-color: var(--bg-surface);
  padding-block: 1rem 1.25rem;
}

.mobile-drawer-inner {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.mobile-nav-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.mobile-nav-link {
  display: block;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-sm);
  text-decoration: none;
  color: var(--text-secondary);
  font-weight: 600;
}

.mobile-nav-link.is-active {
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-weight: 700;
}

.mobile-auth-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.6rem;
}

.website-main {
  flex: 1;
}

.website-main:focus {
  outline: none;
}

.website-footer {
  margin-block-start: auto;
  border-block-start: 1px solid var(--border-color);
  background-color: var(--bg-subtle);
  padding-block: 2.6rem 1.4rem;
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 2rem;
}

.footer-heading {
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
  margin-block-end: 0.75rem;
}

.footer-nav-col ul {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.footer-nav-col a {
  text-decoration: none;
  color: var(--text-secondary);
  font-size: 0.88rem;
  font-weight: 500;
}

.footer-nav-col a:hover {
  color: var(--brand-primary);
  text-decoration: underline;
}

.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  margin-block-start: 2rem;
  padding-block-start: 1.1rem;
  border-block-start: 1px solid var(--border-color);
}

@media (max-width: 960px) {
  .desktop-nav,
  .header-desktop-cta {
    display: none;
  }

  .mobile-nav-toggle {
    display: inline-flex;
  }

  .footer-grid {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
}

@media (max-width: 640px) {
  .utility-meta {
    display: none;
  }
}
</style>
