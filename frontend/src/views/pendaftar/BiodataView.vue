<script setup lang="ts">
import { AlertCircle, Save } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppLayout from '../../components/AppLayout.vue';
import { ApiError, pendaftarApi } from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { useToastStore } from '../../stores/toast';
import type { JenisKelamin } from '../../types/spmb';
import { formatDateInput } from '../../utils/formatters';

const authStore = useAuthStore();
const toastStore = useToastStore();
const router = useRouter();

const loading = ref(true);
const isSubmitting = ref(false);
const errorMessage = ref('');
const hasExisting = ref(false);

const form = reactive({
  nik: '',
  nisn: '',
  namaLengkap: '',
  jenisKelamin: 'LAKI_LAKI' as JenisKelamin,
  tempatLahir: '',
  tanggalLahir: '',
  agama: 'Islam',
  noHp: '',
  alamat: '',
  asalSekolah: '',
  jurusanSekolah: '',
  tahunLulus: 2026,
  namaAyah: '',
  namaIbu: '',
  pekerjaanOrtu: '',
});

const agamaOptions = [
  'Islam',
  'Kristen',
  'Katolik',
  'Hindu',
  'Buddha',
  'Konghucu',
  'Kepercayaan Lainnya',
];

onMounted(async () => {
  try {
    const profile = await pendaftarApi.getMine();
    if (profile) {
      hasExisting.value = true;
      form.nik = profile.nik;
      form.nisn = profile.nisn;
      form.namaLengkap = profile.namaLengkap;
      form.jenisKelamin = profile.jenisKelamin;
      form.tempatLahir = profile.tempatLahir;
      form.tanggalLahir = formatDateInput(profile.tanggalLahir);
      form.agama = profile.agama;
      form.noHp = profile.noHp;
      form.alamat = profile.alamat;
      form.asalSekolah = profile.asalSekolah;
      form.jurusanSekolah = profile.jurusanSekolah;
      form.tahunLulus = profile.tahunLulus;
      form.namaAyah = profile.namaAyah;
      form.namaIbu = profile.namaIbu;
      form.pekerjaanOrtu = profile.pekerjaanOrtu;
    }
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError ? err.message : 'Gagal memuat biodata pendaftar.';
  } finally {
    loading.value = false;
  }
});

async function handleSubmit() {
  errorMessage.value = '';
  isSubmitting.value = true;
  try {
    await pendaftarApi.upsertMine({
      nik: form.nik,
      nisn: form.nisn,
      namaLengkap: form.namaLengkap,
      jenisKelamin: form.jenisKelamin,
      tempatLahir: form.tempatLahir,
      tanggalLahir: form.tanggalLahir,
      agama: form.agama,
      noHp: form.noHp,
      alamat: form.alamat,
      asalSekolah: form.asalSekolah,
      jurusanSekolah: form.jurusanSekolah,
      tahunLulus: Number(form.tahunLulus),
      namaAyah: form.namaAyah,
      namaIbu: form.namaIbu,
      pekerjaanOrtu: form.pekerjaanOrtu,
    });
    await authStore.refreshMe();
    toastStore.show('Biodata pendaftar berhasil disimpan.', 'success');
    if (!hasExisting.value) {
      hasExisting.value = true;
      await router.push('/pendaftar/daftar');
    }
  } catch (err) {
    errorMessage.value =
      err instanceof ApiError ? err.message : 'Gagal menyimpan biodata.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <AppLayout>
    <div>
      <h1>Biodata Calon Peserta</h1>
      <p class="text-muted">
        Pastikan data NIK, NISN, dan asal sekolah sesuai dengan dokumen ijazah/rapor asli.
      </p>
    </div>

    <div v-if="errorMessage" class="callout callout-danger mt-4" role="alert">
      <AlertCircle :size="18" aria-hidden="true" />
      <span>{{ errorMessage }}</span>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat data biodata...</p>

    <form v-else class="form-stack mt-6" @submit.prevent="handleSubmit">
      <fieldset class="form-section">
        <legend>1. Identitas Pribadi</legend>
        <div class="form-grid mt-3">
          <div class="field">
            <label for="nik">
              NIK (Nomor Induk Kependudukan) <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="nik-hint" class="field-hint">Tepat 16 digit angka sesuai KTP/KK.</span>
            <input
              id="nik"
              v-model="form.nik"
              name="nik"
              type="text"
              inputmode="numeric"
              pattern="\d{16}"
              maxlength="16"
              class="field-control mono"
              aria-describedby="nik-hint"
              aria-errormessage="nik-error"
              required
            />
            <span id="nik-error" class="field-error">NIK wajib berupa 16 digit angka.</span>
          </div>

          <div class="field">
            <label for="nisn">
              NISN <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="nisn-hint" class="field-hint">Tepat 10 digit angka (termasuk angka nol di depan).</span>
            <input
              id="nisn"
              v-model="form.nisn"
              name="nisn"
              type="text"
              inputmode="numeric"
              pattern="\d{10}"
              maxlength="10"
              class="field-control mono"
              aria-describedby="nisn-hint"
              aria-errormessage="nisn-error"
              required
            />
            <span id="nisn-error" class="field-error">NISN wajib berupa 10 digit angka.</span>
          </div>

          <div class="field">
            <label for="namaLengkap">
              Nama Lengkap <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="nama-hint" class="field-hint">Sesuai ijazah atau akta kelahiran.</span>
            <input
              id="namaLengkap"
              v-model="form.namaLengkap"
              name="namaLengkap"
              type="text"
              autocomplete="name"
              minlength="3"
              class="field-control"
              aria-describedby="nama-hint"
              aria-errormessage="nama-error"
              required
            />
            <span id="nama-error" class="field-error">Nama lengkap minimal 3 karakter.</span>
          </div>

          <div class="field">
            <span class="field-label">
              Jenis Kelamin <span class="required-mark" aria-hidden="true">*</span>
            </span>
            <div class="radio-group mt-1">
              <label class="radio-pill">
                <input
                  v-model="form.jenisKelamin"
                  type="radio"
                  name="jenisKelamin"
                  value="LAKI_LAKI"
                  required
                />
                <span>Laki-laki</span>
              </label>
              <label class="radio-pill">
                <input
                  v-model="form.jenisKelamin"
                  type="radio"
                  name="jenisKelamin"
                  value="PEREMPUAN"
                  required
                />
                <span>Perempuan</span>
              </label>
            </div>
          </div>

          <div class="field">
            <label for="tempatLahir">
              Tempat Lahir <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="tempatLahir"
              v-model="form.tempatLahir"
              name="tempatLahir"
              type="text"
              class="field-control"
              required
            />
          </div>

          <div class="field">
            <label for="tanggalLahir">
              Tanggal Lahir <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="tanggalLahir"
              v-model="form.tanggalLahir"
              name="tanggalLahir"
              type="date"
              autocomplete="bday"
              class="field-control"
              required
            />
          </div>

          <div class="field">
            <label for="agama">
              Agama <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <select id="agama" v-model="form.agama" name="agama" class="field-control" required>
              <option v-for="item in agamaOptions" :key="item" :value="item">
                {{ item }}
              </option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>2. Kontak &amp; Alamat Domisili</legend>
        <div class="form-grid mt-3">
          <div class="field">
            <label for="noHp">
              Nomor HP / WhatsApp Aktif <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="hp-hint" class="field-hint">Format Indonesia, contoh: 081234567890</span>
            <input
              id="noHp"
              v-model="form.noHp"
              name="noHp"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              pattern="(\+62|62|0)8[1-9][0-9]{6,11}"
              class="field-control mono"
              aria-describedby="hp-hint"
              aria-errormessage="hp-error"
              required
            />
            <span id="hp-error" class="field-error">Masukkan nomor HP Indonesia yang valid.</span>
          </div>

          <div class="field field-full">
            <label for="alamat">
              Alamat Domisili Lengkap <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <textarea
              id="alamat"
              v-model="form.alamat"
              name="alamat"
              autocomplete="street-address"
              minlength="10"
              class="field-control"
              aria-errormessage="alamat-error"
              required
            ></textarea>
            <span id="alamat-error" class="field-error">Alamat domisili minimal 10 karakter.</span>
          </div>
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>3. Riwayat Pendidikan Asal</legend>
        <div class="form-grid mt-3">
          <div class="field">
            <label for="asalSekolah">
              Nama Sekolah Asal (SMP/MTs) <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="asalSekolah"
              v-model="form.asalSekolah"
              name="asalSekolah"
              type="text"
              minlength="3"
              class="field-control"
              required
            />
          </div>

          <div class="field">
            <label for="jurusanSekolah">
              Program / Kelas Asal <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <span id="jurusan-hint" class="field-hint">Misalnya: Reguler, Kelas Unggulan, Tahfidz, Kurikulum Merdeka</span>
            <input
              id="jurusanSekolah"
              v-model="form.jurusanSekolah"
              name="jurusanSekolah"
              type="text"
              class="field-control"
              aria-describedby="jurusan-hint"
              required
            />
          </div>

          <div class="field">
            <label for="tahunLulus">
              Tahun Lulus <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="tahunLulus"
              v-model.number="form.tahunLulus"
              name="tahunLulus"
              type="text"
              inputmode="numeric"
              pattern="20(1[5-9]|2[0-9]|30)"
              maxlength="4"
              class="field-control mono"
              required
            />
          </div>
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>4. Data Orang Tua / Wali</legend>
        <div class="form-grid mt-3">
          <div class="field">
            <label for="namaAyah">
              Nama Ayah Kandung / Wali <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="namaAyah"
              v-model="form.namaAyah"
              name="namaAyah"
              type="text"
              class="field-control"
              required
            />
          </div>

          <div class="field">
            <label for="namaIbu">
              Nama Ibu Kandung <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="namaIbu"
              v-model="form.namaIbu"
              name="namaIbu"
              type="text"
              class="field-control"
              required
            />
          </div>

          <div class="field">
            <label for="pekerjaanOrtu">
              Pekerjaan Orang Tua / Wali <span class="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="pekerjaanOrtu"
              v-model="form.pekerjaanOrtu"
              name="pekerjaanOrtu"
              type="text"
              class="field-control"
              required
            />
          </div>
        </div>
      </fieldset>

      <div class="flex flex-wrap justify-between items-center gap-3">
        <router-link to="/pendaftar" class="btn btn-secondary">Kembali ke Beranda</router-link>
        <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
          <Save :size="18" aria-hidden="true" />
          <span>{{ isSubmitting ? 'Menyimpan...' : 'Simpan Biodata Pendaftar' }}</span>
        </button>
      </div>
    </form>
  </AppLayout>
</template>

<style scoped>
.field-full {
  grid-column: 1 / -1;
}
</style>
