<script setup lang="ts">
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  UserPlus,
} from 'lucide-vue-next';
import { ref } from 'vue';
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
const confirmPassword = ref('');
const showPassword = ref(false);
const errorMessage = ref('');
const isSubmitting = ref(false);

async function handleSubmit() {
  errorMessage.value = '';
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi kata sandi tidak sama.';
    return;
  }

  isSubmitting.value = true;
  try {
    await authStore.register(email.value, password.value);
    const redirectPath = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/pendaftar/biodata';
    toastStore.show('Akun berhasil dibuat!', 'success');
    await router.push(redirectPath);
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError
        ? err.message
        : 'Registrasi gagal. Periksa koneksi ke server.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main id="main-content" class="auth-page" tabindex="-1">
    <div class="auth-container">
      <router-link to="/beranda" class="back-link">
        <ArrowLeft :size="16" aria-hidden="true" />
        Kembali ke Beranda
      </router-link>

      <section class="card auth-card" aria-label="Formulir Registrasi Pendaftar">
        <div class="brand-row">
          <SchoolLogo :size="48" />
          <div>
            <h1>Daftar Akun Pendaftar</h1>
            <p class="text-sm text-muted">Langkah pertama mengikuti seleksi SPMB SMK Tunas Media</p>
          </div>
        </div>

        <div v-if="errorMessage" class="callout callout-danger mt-4" role="alert">
          <AlertCircle :size="18" aria-hidden="true" />
          <span>{{ errorMessage }}</span>
        </div>

        <form class="form-stack mt-4" @submit.prevent="handleSubmit">
          <div class="field">
            <label for="reg-email">
              Alamat Email Aktif <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="reg-email-hint" class="field-hint">
              Gunakan email pribadi yang aktif untuk menerima informasi akun.
            </span>
            <input
              id="reg-email"
              v-model="email"
              name="email"
              type="email"
              class="field-control"
              autocomplete="email"
              aria-describedby="reg-email-hint"
              aria-errormessage="reg-email-error"
              required
            />
            <span id="reg-email-error" class="field-error">
              Masukkan format email yang benar.
            </span>
          </div>

          <div class="field">
            <label for="reg-password">
              Buat Kata Sandi <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <ul id="reg-password-rules" class="rules-list">
              <li>Minimal 8 karakter</li>
              <li>Mengandung huruf besar &amp; huruf kecil</li>
              <li>Mengandung angka dan simbol khusus (mis. !@#$)</li>
            </ul>
            <div class="password-wrap">
              <input
                id="reg-password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                class="field-control"
                autocomplete="new-password"
                minlength="8"
                pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}"
                aria-describedby="reg-password-rules"
                aria-errormessage="reg-password-error"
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
            <span id="reg-password-error" class="field-error">
              Kata sandi belum memenuhi seluruh kriteria keamanan di atas.
            </span>
          </div>

          <div class="field">
            <label for="reg-confirm">
              Ulangi Kata Sandi <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="reg-confirm"
              v-model="confirmPassword"
              name="confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              class="field-control"
              autocomplete="new-password"
              required
            />
          </div>

          <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
            <UserPlus :size="18" aria-hidden="true" />
            <span>{{ isSubmitting ? 'Mendaftarkan Akun...' : 'Buat Akun Pendaftar' }}</span>
          </button>
        </form>

        <p class="text-sm text-muted mt-4">
          Sudah memiliki akun? <router-link to="/login">Masuk di sini</router-link>
        </p>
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
    radial-gradient(circle at 15% 15%, color-mix(in oklab, var(--brand-accent) 8%, transparent), transparent 45%),
    radial-gradient(circle at 88% 85%, color-mix(in oklab, var(--brand-primary) 8%, transparent), transparent 45%),
    var(--dot);
  background-size: 100% 100%, 100% 100%, 24px 24px;
}

.auth-container {
  inline-size: min(540px, 100%);
  display: flex;
  flex-direction: column;
  gap: 1rem;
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

.auth-card {
  padding: 2rem;
  box-shadow: var(--shadow-md);
  border-block-start: 4px solid var(--brand-accent);
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.rules-list {
  margin: 0.15rem 0 0.35rem 1.15rem;
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.field:has(input:user-invalid) .rules-list {
  color: var(--status-danger-fg);
  font-weight: 600;
}

.field:has(input:user-valid) .rules-list {
  color: var(--status-success-fg);
}
</style>
