<script setup lang="ts">
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  LogIn,
} from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SchoolLogo from '../../components/SchoolLogo.vue';
import { ApiError } from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { useToastStore } from '../../stores/toast';

const authStore = useAuthStore();
const toastStore = useToastStore();
const route = useRoute();
const router = useRouter();

const email = ref('');
const password = ref('');
const showPassword = ref(false);
const errorMessage = ref('');
const isSubmitting = ref(false);

const expiredNotice = computed(() => {
  if (authStore.sessionNotice) return authStore.sessionNotice;
  if (route.query.reason === 'expired') {
    return 'Sesi login sebelumnya sudah tidak berlaku atau pengguna berubah. Silakan masuk kembali.';
  }
  return '';
});

function fillDemo(demoEmail: string, demoPass: string) {
  email.value = demoEmail;
  password.value = demoPass;
  errorMessage.value = '';
  authStore.setSessionNotice(null);
}

async function handleSubmit() {
  errorMessage.value = '';
  isSubmitting.value = true;
  try {
    const user = await authStore.login(email.value, password.value);
    toastStore.show('Berhasil masuk ke portal SPMB SMK Tunas Media.', 'success');
    const redirectPath =
      typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
        ? route.query.redirect
        : null;
    const isAdminRedirect = Boolean(redirectPath?.startsWith('/admin'));
    const isPendaftarRedirect = Boolean(redirectPath?.startsWith('/pendaftar'));
    const safeTarget =
      user.role === 'ADMIN'
        ? redirectPath && isAdminRedirect
          ? redirectPath
          : '/admin'
        : redirectPath && !isAdminRedirect && (isPendaftarRedirect || redirectPath.startsWith('/jurusan'))
          ? redirectPath
          : '/pendaftar';
    await router.push(safeTarget);
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError
        ? err.message
        : 'Gagal terhubung ke server. Periksa koneksi backend.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main id="main-content" class="auth-page" tabindex="-1">
    <div class="auth-shell">
      <div class="auth-intro">
        <router-link to="/beranda" class="back-link">
          <ArrowLeft :size="16" aria-hidden="true" />
          Kembali ke Beranda
        </router-link>

        <div class="brand-row">
          <SchoolLogo :size="48" />
          <div>
            <strong>SPMB SMK Tunas Media</strong>
            <p class="text-sm text-muted">Portal Penerimaan Peserta Didik Baru SMK</p>
          </div>
        </div>

        <h1>Masuk ke Portal SPMB SMK Tunas Media</h1>
        <p class="text-muted">
          Gunakan akun Pendaftar (Calon Murid) untuk melengkapi biodata SMP asal, mengunggah
          berkas, dan memantau hasil seleksi, atau masuk sebagai Admin Panitia sekolah.
        </p>

        <section class="demo-box" aria-label="Akun Demo Pengujian">
          <h2>Akun Demo Cepat (Hasil Seed)</h2>
          <div class="demo-list">
            <button
              type="button"
              class="demo-btn"
              @click="fillDemo('admin@smktunasmedia.sch.id', 'AdminSpmb2026!')"
            >
              <strong>Admin Panitia</strong>
              <span class="mono text-xs">admin@smktunasmedia.sch.id</span>
            </button>
            <button
              type="button"
              class="demo-btn"
              @click="fillDemo('nadia.putri@siswa.smktunasmedia.sch.id', 'Pendaftar2026!')"
            >
              <strong>Calon Murid (Lulus PPLG)</strong>
              <span class="mono text-xs">nadia.putri@siswa...</span>
            </button>
            <button
              type="button"
              class="demo-btn"
              @click="fillDemo('rakha.pratama@siswa.smktunasmedia.sch.id', 'Pendaftar2026!')"
            >
              <strong>Calon Murid (Menunggu DKV)</strong>
              <span class="mono text-xs">rakha.pratama@siswa...</span>
            </button>
            <button
              type="button"
              class="demo-btn"
              @click="fillDemo('siti.aisyah@siswa.smktunasmedia.sch.id', 'Pendaftar2026!')"
            >
              <strong>Calon Murid (Revisi MPLB)</strong>
              <span class="mono text-xs">siti.aisyah@siswa...</span>
            </button>
          </div>
        </section>
      </div>

      <section class="card auth-card" aria-label="Formulir Login">
        <h2>Masuk Portal</h2>
        <p class="text-sm text-muted mt-1">
          Belum punya akun calon murid?
          <router-link to="/register">Daftar sekarang</router-link>
        </p>

        <div v-if="errorMessage" class="callout callout-danger mt-4" role="alert">
          <AlertCircle :size="18" aria-hidden="true" />
          <span>{{ errorMessage }}</span>
        </div>

        <div v-else-if="expiredNotice" class="callout callout-warn mt-4" role="status">
          <AlertCircle :size="18" aria-hidden="true" />
          <span>{{ expiredNotice }}</span>
        </div>

        <form class="form-stack mt-4" @submit.prevent="handleSubmit">
          <div class="field">
            <label for="login-email">
              Alamat Email <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="login-email-hint" class="field-hint">Contoh: nama@siswa.smktunasmedia.sch.id</span>
            <input
              id="login-email"
              v-model="email"
              name="email"
              type="email"
              class="field-control"
              autocomplete="username"
              aria-describedby="login-email-hint"
              aria-errormessage="login-email-error"
              required
            />
            <span id="login-email-error" class="field-error">
              Masukkan alamat email yang valid.
            </span>
          </div>

          <div class="field">
            <label for="login-password">
              Kata Sandi <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <div class="password-wrap">
              <input
                id="login-password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                class="field-control"
                autocomplete="current-password"
                aria-errormessage="login-pass-error"
                required
              />
              <button
                type="button"
                class="password-toggle"
                :aria-pressed="showPassword"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="18" aria-hidden="true" />
                <Eye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
            <span id="login-pass-error" class="field-error">
              Kata sandi wajib diisi.
            </span>
          </div>

          <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
            <LogIn :size="18" aria-hidden="true" />
            <span>{{ isSubmitting ? 'Memproses...' : 'Masuk ke Portal' }}</span>
          </button>
        </form>
      </section>
    </div>
  </main>
</template>

<style scoped>
.auth-page {
  --dot: radial-gradient(
    circle,
    color-mix(in oklab, var(--brand-primary) 13%, transparent) 1px,
    transparent 1.25px
  );
  min-block-size: 100dvh;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  background-color: var(--bg-canvas);
  background-image:
    radial-gradient(circle at 85% 15%, color-mix(in oklab, var(--brand-primary) 9%, transparent), transparent 45%),
    radial-gradient(circle at 10% 90%, color-mix(in oklab, var(--brand-accent) 7%, transparent), transparent 40%),
    var(--dot);
  background-size: 100% 100%, 100% 100%, 24px 24px;
}

.auth-shell {
  inline-size: min(1020px, 100%);
  display: grid;
  grid-template-columns: 1.1fr 0.95fr;
  gap: 2.5rem;
  align-items: start;
}

.auth-intro {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
  align-self: flex-start;
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  background-color: var(--bg-subtle);
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.demo-box {
  padding: 1.1rem;
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.demo-box h2 {
  font-size: 0.9rem;
  color: var(--brand-primary);
  margin-block-end: 0.75rem;
}

.demo-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.65rem;
}

.demo-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  background-color: var(--bg-subtle);
  color: var(--text-primary);
  text-align: start;
  cursor: pointer;
  font-size: 0.82rem;
  transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
}

.demo-btn:hover {
  border-color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
  transform: translateY(-1px);
}

.auth-card {
  padding: 2rem;
  box-shadow: var(--shadow-md);
  border-block-start: 4px solid var(--brand-primary);
}

@media (max-width: 860px) {
  .auth-shell {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .demo-list {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .demo-btn:hover {
    transform: none;
  }
}
</style>
