<script setup lang="ts">
import { Search as SearchIcon, ShieldOff, UserCheck, UserPlus } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import { ApiError, usersApi } from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { useToastStore } from '../../stores/toast';
import type { Role, UserAccount } from '../../types/spmb';
import { formatTanggal } from '../../utils/formatters';

const authStore = useAuthStore();
const toastStore = useToastStore();

const loading = ref(true);
const rows = ref<UserAccount[]>([]);
const createModalOpen = ref(false);
const isCreating = ref(false);

const filters = reactive({
  role: '' as '' | Role,
  search: '',
});

const newForm = reactive({
  email: '',
  password: '',
  role: 'ADMIN' as Role,
});

async function loadUsers() {
  loading.value = true;
  try {
    rows.value = await usersApi.list({
      role: filters.role || undefined,
      search: filters.search || undefined,
    });
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat daftar akun pengguna.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(loadUsers);

async function toggleActive(user: UserAccount) {
  try {
    await usersApi.updateStatus(user.id, !user.isActive);
    toastStore.show(
      `Akun ${user.email} berhasil ${user.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`,
      'success',
    );
    await loadUsers();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memperbarui status akun.',
      'error',
    );
  }
}

async function handleCreateUser() {
  isCreating.value = true;
  try {
    await usersApi.create({
      email: newForm.email,
      password: newForm.password,
      role: newForm.role,
    });
    toastStore.show('Pengguna baru berhasil ditambahkan.', 'success');
    createModalOpen.value = false;
    newForm.email = '';
    newForm.password = '';
    await loadUsers();
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menambah pengguna.',
      'error',
    );
  } finally {
    isCreating.value = false;
  }
}
</script>

<template>
  <AppLayout>
    <div class="page-head">
      <div>
        <h1>Manajemen Akun Pengguna</h1>
        <p class="text-muted">
          Kelola akun Admin Panitia dan Pendaftar serta status keaktifan akses portal.
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="createModalOpen = true">
        <UserPlus :size="17" aria-hidden="true" />
        Tambah Akun Admin / User
      </button>
    </div>

    <search class="card mt-6">
      <form class="filter-row" @submit.prevent="loadUsers">
        <div class="field">
          <label for="user-search">Cari Email / Nama</label>
          <input
            id="user-search"
            v-model="filters.search"
            type="search"
            class="field-control"
            placeholder="Ketik email atau nama..."
          />
        </div>
        <div class="field">
          <label for="user-role">Role</label>
          <select id="user-role" v-model="filters.role" class="field-control">
            <option value="">Semua Role</option>
            <option value="ADMIN">ADMIN</option>
            <option value="PENDAFTAR">PENDAFTAR</option>
          </select>
        </div>
        <div class="flex items-end">
          <button type="submit" class="btn btn-primary">
            <SearchIcon :size="16" aria-hidden="true" />
            Cari
          </button>
        </div>
      </form>
    </search>

    <section class="card mt-6" aria-label="Tabel Pengguna">
      <div class="table-wrapper">
        <table class="data-table">
          <caption>Daftar Akun Terdaftar ({{ rows.length }} akun)</caption>
          <thead>
            <tr>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Profil Terkait</th>
              <th scope="col">Terdaftar</th>
              <th scope="col">Status</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="6" class="text-muted">Memuat daftar akun...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="6" class="text-muted">Tidak ditemukan akun pengguna yang sesuai filter.</td>
            </tr>
            <tr v-for="u in rows" :key="u.id">
              <th scope="row" class="mono">{{ u.email }}</th>
              <td data-label="Role">
                <span class="role-chip">{{ u.role }}</span>
              </td>
              <td data-label="Profil">
                <template v-if="u.pendaftar">
                  <strong>{{ u.pendaftar.namaLengkap }}</strong>
                  <div class="text-xs text-muted">{{ u.pendaftar.asalSekolah }}</div>
                </template>
                <span v-else class="text-xs text-muted">
                  {{ u.role === 'ADMIN' ? 'Akun Panitia' : 'Belum isi biodata' }}
                </span>
              </td>
              <td data-label="Terdaftar">{{ formatTanggal(u.createdAt) }}</td>
              <td data-label="Status">
                <StatusBadge
                  :status="String(u.isActive)"
                  kind="boolean"
                  true-label="Aktif"
                  false-label="Nonaktif"
                />
              </td>
              <td data-label="Aksi">
                <button
                  type="button"
                  class="btn btn-sm"
                  :class="u.isActive ? 'btn-danger' : 'btn-primary'"
                  :disabled="u.id === authStore.user?.id"
                  @click="toggleActive(u)"
                >
                  <ShieldOff v-if="u.isActive" :size="14" aria-hidden="true" />
                  <UserCheck v-else :size="14" aria-hidden="true" />
                  <span>{{ u.isActive ? 'Nonaktifkan' : 'Aktifkan' }}</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <BaseDialog
      :open="createModalOpen"
      title="Tambah Akun Pengguna Baru"
      @close="createModalOpen = false"
    >
      <form class="form-stack" @submit.prevent="handleCreateUser">
        <div class="field">
          <label for="new-user-email">Alamat Email</label>
          <input
            id="new-user-email"
            v-model="newForm.email"
            type="email"
            class="field-control"
            required
          />
        </div>

        <div class="field">
          <label for="new-user-pass">Kata Sandi Awal (min. 8 karakter)</label>
          <input
            id="new-user-pass"
            v-model="newForm.password"
            type="password"
            minlength="8"
            class="field-control"
            required
          />
        </div>

        <div class="field">
          <span class="field-label">Role Akses</span>
          <div class="radio-group mt-1">
            <label class="radio-pill">
              <input v-model="newForm.role" type="radio" name="newRole" value="ADMIN" />
              <span>ADMIN (Panitia)</span>
            </label>
            <label class="radio-pill">
              <input v-model="newForm.role" type="radio" name="newRole" value="PENDAFTAR" />
              <span>PENDAFTAR</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="createModalOpen = false">
            Batal
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isCreating">
            {{ isCreating ? 'Menyimpan...' : 'Buat Akun' }}
          </button>
        </div>
      </form>
    </BaseDialog>
  </AppLayout>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.filter-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr auto;
  align-items: end;
  gap: 1rem;
}

.filter-row .field {
  min-inline-size: 0;
}

.filter-row .btn {
  min-block-size: 46px;
}

.role-chip {
  font-size: 0.76rem;
  font-weight: 700;
  padding: 0.2rem 0.55rem;
  border-radius: 0.35rem;
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
}

@media (max-width: 720px) {
  .filter-row {
    grid-template-columns: 1fr;
  }
}
</style>
