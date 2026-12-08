<script setup lang="ts">
import {
  Award,
  BookOpen,
  CreditCard,
  FileCheck2,
  FileText,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Route,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-vue-next';
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ApiError, authApi } from '../services/api';
import { useAuthStore } from '../stores/auth';
import { useToastStore } from '../stores/toast';
import BaseDialog from './BaseDialog.vue';
import SchoolLogo from './SchoolLogo.vue';

const authStore = useAuthStore();
const toastStore = useToastStore();
const route = useRoute();
const router = useRouter();
const mobileMenuOpen = ref(false);
const passwordDialogOpen = ref(false);
const isChangingPassword = ref(false);
const passForm = reactive({
  currentPassword: '',
  newPassword: '',
});

function closePasswordDialog() {
  passwordDialogOpen.value = false;
  passForm.currentPassword = '';
  passForm.newPassword = '';
}

async function handleChangePassword() {
  isChangingPassword.value = true;
  try {
    await authApi.changePassword({
      currentPassword: passForm.currentPassword,
      newPassword: passForm.newPassword,
    });
    toastStore.show('Kata sandi berhasil diperbarui.', 'success');
    closePasswordDialog();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal mengubah kata sandi.',
      'error',
    );
  } finally {
    isChangingPassword.value = false;
  }
}

const navItems = computed(() => {
  if (authStore.isAdmin) {
    return [
      { to: '/admin', label: 'Ringkasan Admin', icon: LayoutDashboard },
      { to: '/admin/pendaftaran', label: 'Data & Verifikasi', icon: FileCheck2 },
      { to: '/admin/pembayaran', label: 'Verifikasi Pembayaran', icon: CreditCard },
      { to: '/admin/nilai', label: 'Nilai & Kelulusan', icon: Award },
      { to: '/admin/jalur', label: 'Jalur Seleksi', icon: Route },
      { to: '/admin/prodi', label: 'Jurusan SMK', icon: BookOpen },
      { to: '/admin/persyaratan', label: 'Persyaratan Berkas', icon: FileText },
      { to: '/admin/users', label: 'Kelola Pengguna', icon: Users },
    ];
  }

  return [
    { to: '/pendaftar', label: 'Beranda Pendaftar', icon: LayoutDashboard },
    { to: '/pendaftar/biodata', label: 'Biodata Diri', icon: UserCheck },
    { to: '/pendaftar/daftar', label: 'Pilih Jalur & Jurusan', icon: Route },
    { to: '/pendaftar/berkas', label: 'Unggah Berkas', icon: FileText },
    { to: '/pendaftar/pembayaran', label: 'Pembayaran', icon: CreditCard },
    { to: '/pendaftar/hasil', label: 'Kartu & Pengumuman', icon: Award },
  ];
});

function isCurrentRoute(to: string): boolean {
  if (to === '/admin' || to === '/pendaftar') {
    return route.path === to;
  }
  return route.path.startsWith(to);
}

function handleLogout() {
  authStore.logout();
  router.push('/login');
}
</script>

<template>
  <div class="app-shell">
    <a href="#main-content" class="skip-link visually-hidden">Langsung ke konten utama</a>

    <aside
      class="sidebar no-print"
      :class="{ 'is-open': mobileMenuOpen }"
      aria-label="Sidebar Portal"
    >
      <div class="sidebar-brand">
        <router-link to="/beranda" class="brand-link" @click="mobileMenuOpen = false">
          <SchoolLogo :size="42" />
          <span>
            <strong class="brand-title">SPMB SMK Tunas Media</strong>
            <span class="brand-sub">Tahun Ajaran 2026/2027</span>
          </span>
        </router-link>
        <button
          type="button"
          class="btn btn-ghost btn-sm mobile-close"
          aria-label="Tutup menu navigasi"
          @click="mobileMenuOpen = false"
        >
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <div class="role-pill-box">
        <ShieldCheck v-if="authStore.isAdmin" :size="16" aria-hidden="true" />
        <UserCheck v-else :size="16" aria-hidden="true" />
        <span>Portal {{ authStore.isAdmin ? 'Admin Panitia' : 'Pendaftar' }}</span>
      </div>

      <nav class="sidebar-nav" aria-label="Menu Utama">
        <ul role="list" class="nav-list">
          <li v-for="item in navItems" :key="item.to">
            <router-link
              :to="item.to"
              class="nav-item"
              :class="{ 'is-active': isCurrentRoute(item.to) }"
              :aria-current="isCurrentRoute(item.to) ? 'page' : undefined"
              @click="mobileMenuOpen = false"
            >
              <component :is="item.icon" :size="18" aria-hidden="true" />
              <span>{{ item.label }}</span>
            </router-link>
          </li>
        </ul>
      </nav>

      <div class="sidebar-footer">
        <div class="user-card">
          <p class="user-email">{{ authStore.user?.email }}</p>
          <p class="user-role">
            {{ authStore.user?.pendaftar?.namaLengkap || (authStore.isAdmin ? 'Administrator SPMB' : 'Calon Peserta') }}
          </p>
        </div>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary btn-sm logout-btn"
            @click="passwordDialogOpen = true"
          >
            <KeyRound :size="15" aria-hidden="true" />
            <span>Sandi</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm logout-btn" @click="handleLogout">
            <LogOut :size="15" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </aside>

    <div
      v-if="mobileMenuOpen"
      class="sidebar-backdrop no-print"
      aria-hidden="true"
      @click="mobileMenuOpen = false"
    ></div>

    <div class="main-column">
      <header class="topbar no-print">
        <div class="topbar-left">
          <button
            type="button"
            class="btn btn-secondary btn-sm mobile-trigger"
            aria-label="Buka menu navigasi"
            :aria-expanded="mobileMenuOpen"
            @click="mobileMenuOpen = true"
          >
            <Menu :size="19" aria-hidden="true" />
          </button>
          <p class="topbar-crumb">{{ route.meta.heading || 'Portal SPMB SMK Tunas Media' }}</p>
        </div>

        <div class="topbar-actions flex items-center gap-2">
          <span class="ta-pill text-xs">TA 2026/2027</span>
          <router-link to="/beranda" class="btn btn-ghost btn-sm">
            <Globe :size="16" aria-hidden="true" />
            <span class="topbar-link-label">Beranda Web</span>
          </router-link>
        </div>
      </header>

      <main id="main-content" class="page-container" tabindex="-1">
        <slot />
      </main>
    </div>

    <BaseDialog
      :open="passwordDialogOpen"
      title="Ubah Kata Sandi Akun"
      @close="closePasswordDialog"
    >
      <form class="form-stack" @submit.prevent="handleChangePassword">
        <div class="field">
          <label for="cur-pass">Kata Sandi Saat Ini</label>
          <input
            id="cur-pass"
            v-model="passForm.currentPassword"
            type="password"
            autocomplete="current-password"
            class="field-control"
            required
          />
        </div>
        <div class="field">
          <label for="new-pass">Kata Sandi Baru</label>
          <span id="new-pass-hint" class="field-hint">
            Minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.
          </span>
          <input
            id="new-pass"
            v-model="passForm.newPassword"
            type="password"
            autocomplete="new-password"
            minlength="8"
            pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}"
            aria-describedby="new-pass-hint"
            class="field-control"
            required
          />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="closePasswordDialog">
            Batal
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isChangingPassword">
            {{ isChangingPassword ? 'Menyimpan...' : 'Simpan Kata Sandi' }}
          </button>
        </div>
      </form>
    </BaseDialog>
  </div>
</template>

<style scoped>
.app-shell {
  display: grid;
  grid-template-columns: 272px 1fr;
  min-block-size: 100dvh;
}

.sidebar {
  position: sticky;
  inset-block-start: 0;
  block-size: 100dvh;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  padding: 1.35rem 1.05rem;
  background-color: color-mix(in oklab, var(--bg-subtle) 55%, var(--bg-surface));
  border-inline-end: 1px solid var(--border-color);
  overflow-y: auto;
  z-index: 40;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
  color: var(--text-primary);
}

.brand-title {
  display: block;
  font-size: 1.05rem;
  line-height: 1.15;
}

.brand-sub {
  display: block;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.role-pill-box {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.8rem;
  border-radius: var(--radius-sm);
  background-color: var(--brand-accent-soft);
  color: var(--brand-accent);
  font-size: 0.82rem;
  font-weight: 700;
}

.sidebar-nav {
  flex: 1;
}

.nav-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-block-size: 44px;
  padding: 0.6rem 0.85rem;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.92rem;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.nav-item:hover {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.nav-item.is-active {
  background-color: var(--brand-primary);
  color: var(--brand-primary-ink);
  box-shadow: 0 3px 10px color-mix(in oklab, var(--brand-primary) 24%, transparent);
}

.ta-pill {
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
}

.sidebar-footer {
  border-block-start: 1px solid var(--border-color);
  padding-block-start: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.user-card {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.user-email {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.user-role {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.logout-btn {
  inline-size: 100%;
}

.main-column {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
}

.topbar {
  position: sticky;
  inset-block-start: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-block-size: 62px;
  padding-inline: 1.5rem;
  background-color: color-mix(in oklab, var(--bg-surface) 97%, transparent);
  border-block-end: 1px solid var(--border-color);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.topbar-crumb {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--text-primary);
}

.page-container {
  flex: 1;
  padding: 1.6rem 1.75rem 3rem;
  max-inline-size: 1320px;
  inline-size: 100%;
  margin-inline: auto;
}

.mobile-trigger,
.mobile-close,
.sidebar-backdrop {
  display: none;
}

@media (max-width: 960px) {
  .app-shell {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: fixed;
    inset-block: 0;
    inset-inline-start: 0;
    inline-size: min(290px, 85vw);
    transform: translateX(-100%);
    transition: transform 0.2s ease;
  }

  .sidebar.is-open {
    transform: translateX(0);
    box-shadow: var(--shadow-lg);
  }

  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 35;
    background-color: rgba(26, 22, 37, 0.45);
  }

  .mobile-trigger,
  .mobile-close {
    display: inline-flex;
  }

  .page-container {
    padding: 1.15rem 1rem 2.5rem;
  }

  .topbar {
    padding-inline: 1rem;
  }
}

@media (max-width: 520px) {
  .topbar-link-label {
    display: none;
  }
}

@media print {
  .app-shell {
    display: block;
  }

  .page-container {
    padding: 0;
    max-inline-size: 100%;
  }
}
</style>
