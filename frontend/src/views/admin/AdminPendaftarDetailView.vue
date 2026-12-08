<script setup lang="ts">
import {
  ArrowLeft,
  Check,
  Eye,
  FileCheck2,
  ShieldCheck,
  X,
} from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from '../../components/AppLayout.vue';
import BaseDialog from '../../components/BaseDialog.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import {
  ApiError,
  berkasApi,
  pembayaranApi,
  pendaftaranApi,
} from '../../services/api';
import { useToastStore } from '../../stores/toast';
import type {
  BerkasPendaftar,
  Pendaftaran,
  StatusDaftarUlang,
  StatusPendaftaran,
} from '../../types/spmb';
import {
  formatJenisBerkas,
  formatMetodeBayar,
  formatRupiah,
  formatTanggal,
} from '../../utils/formatters';

const route = useRoute();
const toastStore = useToastStore();

const loading = ref(true);
const reg = ref<Pendaftaran | null>(null);
const previewDoc = ref<{ title: string; url: string } | null>(null);

const rejectDialogTarget = ref<BerkasPendaftar | null>(null);
const rejectReason = ref('');
const processingDocId = ref<number | null>(null);

const verifyForm = reactive({
  statusPendaftaran: 'TERVERIFIKASI' as StatusPendaftaran,
  catatanVerifikator: '',
});
const isSavingVerify = ref(false);
const isUpdatingDaftarUlang = ref(false);
const daftarUlangModalMode = ref<'BELUM_DAFTAR_ULANG' | 'MENGUNDURKAN_DIRI' | null>(null);
const daftarUlangAdminNote = ref('');

async function loadDetail(silent = false) {
  if (!silent) {
    loading.value = true;
  }
  try {
    const id = Number(route.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      reg.value = null;
      toastStore.show('ID pendaftaran tidak valid.', 'error');
      return;
    }
    const data = await pendaftaranApi.getOne(id);
    reg.value = data;
    verifyForm.statusPendaftaran = data.statusPendaftaran;
    verifyForm.catatanVerifikator = data.catatanVerifikator || '';
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memuat detail pendaftaran.',
      'error',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(() => loadDetail());

async function validateDocValid(doc: BerkasPendaftar) {
  processingDocId.value = doc.id;
  try {
    await berkasApi.validate(doc.id, { statusValidasi: 'VALID' });
    toastStore.show(`Berkas ${formatJenisBerkas(doc.jenisBerkas)} ditandai VALID.`, 'success');
    await loadDetail(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memvalidasi berkas.',
      'error',
    );
  } finally {
    processingDocId.value = null;
  }
}

async function confirmRejectDoc() {
  if (!rejectDialogTarget.value) return;
  const targetId = rejectDialogTarget.value.id;
  processingDocId.value = targetId;
  try {
    await berkasApi.validate(targetId, {
      statusValidasi: 'DITOLAK',
      keteranganTolak: rejectReason.value,
    });
    toastStore.show('Berkas ditolak dengan keterangan revisi.', 'warn');
    rejectDialogTarget.value = null;
    rejectReason.value = '';
    await loadDetail(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menolak berkas.',
      'error',
    );
  } finally {
    processingDocId.value = null;
  }
}

async function verifyPayment(pembayaranId: number, statusBayar: 'LUNAS' | 'DITOLAK') {
  try {
    await pembayaranApi.verify(pembayaranId, statusBayar);
    toastStore.show(`Pembayaran diperbarui ke ${statusBayar}.`, 'success');
    await loadDetail(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memperbarui pembayaran.',
      'error',
    );
  }
}

async function saveVerification() {
  if (!reg.value) return;
  isSavingVerify.value = true;
  try {
    await pendaftaranApi.verify(reg.value.id, {
      statusPendaftaran: verifyForm.statusPendaftaran,
      catatanVerifikator: verifyForm.catatanVerifikator || undefined,
    });
    toastStore.show('Status verifikasi pendaftaran berhasil disimpan.', 'success');
    await loadDetail(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal menyimpan keputusan verifikasi.',
      'error',
    );
  } finally {
    isSavingVerify.value = false;
  }
}

async function handleVerifyDaftarUlang(
  status: StatusDaftarUlang,
  catatan?: string,
) {
  if (!reg.value) return;
  isUpdatingDaftarUlang.value = true;
  try {
    await pendaftaranApi.verifyDaftarUlang(reg.value.id, {
      statusDaftarUlang: status,
      catatanDaftarUlang: catatan || undefined,
    });
    toastStore.show('Status daftar ulang peserta berhasil diperbarui.', 'success');
    daftarUlangModalMode.value = null;
    daftarUlangAdminNote.value = '';
    await loadDetail(true);
  } catch (err) {
    toastStore.show(
      err instanceof ApiError ? err.message : 'Gagal memperbarui status daftar ulang.',
      'error',
    );
  } finally {
    isUpdatingDaftarUlang.value = false;
  }
}
</script>

<template>
  <AppLayout>
    <div>
      <router-link to="/admin/pendaftaran" class="btn btn-ghost btn-sm">
        <ArrowLeft :size="16" aria-hidden="true" />
        Kembali ke Daftar Pendaftar
      </router-link>
    </div>

    <p v-if="loading" class="text-muted mt-4">Memuat detail peserta...</p>

    <template v-else-if="reg">
      <div class="detail-head card mt-3">
        <div>
          <span class="mono no-reg">{{ reg.noPendaftaran }}</span>
          <h1 class="mt-1">{{ reg.pendaftar?.namaLengkap }}</h1>
          <p class="text-muted text-sm">
            <template v-if="reg.detailPendaftarans?.length">
              {{
                reg.detailPendaftarans
                  .map((d) => `Pilihan ${d.pilihanKe}: ${d.prodi?.namaProdi} (${d.prodi?.kodeProdi})`)
                  .join(' · ')
              }}
            </template>
            <template v-else>
              {{ reg.prodi?.namaProdi }} ({{ reg.prodi?.kodeProdi }})
            </template>
            · {{ reg.jalur?.namaJalur }} · Daftar {{ formatTanggal(reg.tanggalDaftar, true) }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <StatusBadge :status="reg.statusPendaftaran" kind="pendaftaran" />
          <StatusBadge :status="reg.statusKelulusan" kind="kelulusan" />
          <StatusBadge
            v-if="reg.statusKelulusan === 'LULUS'"
            :status="reg.statusDaftarUlang"
            kind="daftarUlang"
          />
        </div>
      </div>

      <div class="detail-grid mt-6">
        <!-- Biodata Lengkap -->
        <section class="card" aria-label="Biodata Pendaftar">
          <h2>Biodata Lengkap Peserta</h2>
          <dl class="bio-dl mt-4">
            <div><dt>Email Akun</dt><dd>{{ reg.pendaftar?.user?.email }}</dd></div>
            <div><dt>NIK</dt><dd class="mono">{{ reg.pendaftar?.nik }}</dd></div>
            <div><dt>NISN</dt><dd class="mono">{{ reg.pendaftar?.nisn }}</dd></div>
            <div><dt>Jenis Kelamin</dt><dd>{{ reg.pendaftar?.jenisKelamin === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan' }}</dd></div>
            <div><dt>Tempat, Tgl Lahir</dt><dd>{{ reg.pendaftar?.tempatLahir }}, {{ formatTanggal(reg.pendaftar?.tanggalLahir) }}</dd></div>
            <div><dt>Agama</dt><dd>{{ reg.pendaftar?.agama }}</dd></div>
            <div><dt>Nomor HP</dt><dd class="mono">{{ reg.pendaftar?.noHp }}</dd></div>
            <div><dt>Asal Sekolah</dt><dd>{{ reg.pendaftar?.asalSekolah }} ({{ reg.pendaftar?.jurusanSekolah }}, {{ reg.pendaftar?.tahunLulus }})</dd></div>
            <div><dt>Nama Ayah</dt><dd>{{ reg.pendaftar?.namaAyah }}</dd></div>
            <div><dt>Nama Ibu</dt><dd>{{ reg.pendaftar?.namaIbu }}</dd></div>
            <div><dt>Pekerjaan Ortu</dt><dd>{{ reg.pendaftar?.pekerjaanOrtu }}</dd></div>
            <div style="grid-column: 1 / -1;"><dt>Alamat</dt><dd>{{ reg.pendaftar?.alamat }}</dd></div>
          </dl>
        </section>

        <!-- Pembayaran & Keputusan Verifikasi -->
        <div class="side-stack">
          <section class="card" aria-label="Status Pembayaran">
            <h2>Status Pembayaran</h2>
            <p v-if="!reg.pembayaran || reg.pembayaran.length === 0" class="text-sm text-muted mt-3">
              Kode pembayaran belum diterbitkan. Setelah pendaftaran dinyatakan
              <strong>Terverifikasi</strong>, kode pembayaran akan muncul otomatis di akun Pendaftar.
            </p>
            <div v-for="pay in reg.pembayaran" :key="pay.id" class="card-muted mt-3">
              <div class="flex items-center justify-between gap-2">
                <span class="mono font-bold">{{ pay.kodeInvoice }}</span>
                <StatusBadge :status="pay.statusBayar" kind="bayar" />
              </div>
              <p class="mt-2 font-bold">{{ formatRupiah(pay.jumlahBayar) }}</p>
              <p class="text-xs text-muted">
                {{ formatMetodeBayar(pay.metodePembayaran) }} · {{ formatTanggal(pay.waktuBayar, true) }}
              </p>
              <p v-if="pay.statusBayar === 'BELUM_BAYAR'" class="text-xs text-muted mt-2">
                Kode pembayaran sudah muncul di akun Pendaftar. Menunggu Pendaftar mengajukan pembayaran.
              </p>
              <div class="flex flex-wrap gap-2 mt-3">
                <button
                  v-if="pay.buktiBayarPath"
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click="previewDoc = { title: `Bukti ${pay.kodeInvoice}`, url: pay.buktiBayarPath! }"
                >
                  <Eye :size="15" aria-hidden="true" />
                  Bukti Bayar
                </button>
                <button
                  v-if="pay.statusBayar === 'MENUNGGU_KONFIRMASI'"
                  type="button"
                  class="btn btn-primary btn-sm"
                  @click="verifyPayment(pay.id, 'LUNAS')"
                >
                  <Check :size="15" aria-hidden="true" />
                  Konfirmasi Lunas
                </button>
                <button
                  v-if="pay.statusBayar === 'MENUNGGU_KONFIRMASI'"
                  type="button"
                  class="btn btn-danger btn-sm"
                  @click="verifyPayment(pay.id, 'DITOLAK')"
                >
                  <X :size="15" aria-hidden="true" />
                  Tolak
                </button>
              </div>
            </div>
          </section>

          <section class="card" aria-label="Keputusan Verifikasi Pendaftaran">
            <div class="flex items-center gap-2">
              <ShieldCheck :size="20" aria-hidden="true" />
              <h2>Keputusan Verifikasi Panitia</h2>
            </div>
            <form class="form-stack mt-3" @submit.prevent="saveVerification">
              <div class="field">
                <label for="verify-status">Status Pendaftaran</label>
                <select id="verify-status" v-model="verifyForm.statusPendaftaran" class="field-control">
                  <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
                  <option value="TERVERIFIKASI">Terverifikasi (Lolos Administrasi)</option>
                  <option value="PERLU_REVISI">Perlu Revisi Berkas</option>
                  <option value="DITOLAK">Ditolak</option>
                </select>
              </div>

              <div class="field">
                <label for="verify-note">Catatan Verifikator</label>
                <textarea
                  id="verify-note"
                  v-model="verifyForm.catatanVerifikator"
                  class="field-control"
                  placeholder="Wajib diisi jika meminta revisi atau menolak..."
                ></textarea>
              </div>

              <button type="submit" class="btn btn-primary" :disabled="isSavingVerify">
                {{ isSavingVerify ? 'Menyimpan...' : 'Simpan Keputusan Verifikasi' }}
              </button>
            </form>

            <div
              v-if="reg.statusPendaftaran === 'TERVERIFIKASI'"
              class="card-muted mt-4 flex flex-wrap items-center justify-between gap-2"
            >
              <span class="text-sm">
                <strong>Nilai Akhir:</strong>
                {{ reg.nilaiSeleksi ? reg.nilaiSeleksi.nilaiAkhir : 'Belum dinilai' }}
              </span>
              <router-link to="/admin/nilai" class="btn btn-secondary btn-sm">
                Kelola Nilai &amp; Kelulusan
              </router-link>
            </div>
          </section>

          <section
            v-if="reg.statusKelulusan === 'LULUS'"
            class="card"
            aria-label="Verifikasi Daftar Ulang"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <FileCheck2 :size="20" aria-hidden="true" />
                <h2>Verifikasi Daftar Ulang</h2>
              </div>
              <StatusBadge :status="reg.statusDaftarUlang" kind="daftarUlang" />
            </div>

            <div class="card-muted mt-3 text-sm">
              <p>
                <strong>Waktu Konfirmasi:</strong>
                {{ formatTanggal(reg.tanggalDaftarUlang, true) }}
              </p>
              <p v-if="reg.catatanDaftarUlang" class="mt-1">
                <strong>Catatan:</strong> {{ reg.catatanDaftarUlang }}
              </p>
              <button
                v-if="reg.buktiDaftarUlangPath"
                type="button"
                class="btn btn-secondary btn-sm mt-2"
                @click="
                  previewDoc = {
                    title: `Bukti Daftar Ulang ${reg.noPendaftaran}`,
                    url: reg.buktiDaftarUlangPath!,
                  }
                "
              >
                <Eye :size="15" aria-hidden="true" />
                Lihat Berkas Daftar Ulang
              </button>
              <p v-else class="text-xs text-muted mt-1">
                Peserta belum mengunggah dokumen daftar ulang.
              </p>
            </div>

            <div
              v-if="
                reg.statusDaftarUlang !== 'TERKONFIRMASI' &&
                reg.statusDaftarUlang !== 'MENGUNDURKAN_DIRI'
              "
              class="flex flex-wrap gap-2 mt-3"
            >
              <button
                type="button"
                class="btn btn-primary btn-sm"
                :disabled="isUpdatingDaftarUlang || !reg.buktiDaftarUlangPath"
                @click="handleVerifyDaftarUlang('TERKONFIRMASI')"
              >
                <Check :size="15" aria-hidden="true" />
                Sahkan Daftar Ulang
              </button>
              <button
                v-if="reg.statusDaftarUlang === 'MENUNGGU_VERIFIKASI'"
                type="button"
                class="btn btn-secondary btn-sm"
                :disabled="isUpdatingDaftarUlang"
                @click="
                  daftarUlangModalMode = 'BELUM_DAFTAR_ULANG';
                  daftarUlangAdminNote = ''
                "
              >
                Minta Kirim Ulang
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                :disabled="isUpdatingDaftarUlang"
                @click="
                  daftarUlangModalMode = 'MENGUNDURKAN_DIRI';
                  daftarUlangAdminNote = ''
                "
              >
                <X :size="15" aria-hidden="true" />
                Catat Mengundurkan Diri
              </button>
            </div>
          </section>
        </div>
      </div>

      <!-- Berkas Persyaratan -->
      <section class="card mt-6" aria-label="Validasi Berkas Pendaftar">
        <h2>Validasi Berkas Pendaftar ({{ reg.berkas?.length ?? 0 }} dokumen)</h2>
        <div class="table-wrapper mt-4">
          <table class="data-table">
            <caption>Daftar Dokumen Unggahan Peserta</caption>
            <thead>
              <tr>
                <th scope="col">Jenis Berkas</th>
                <th scope="col">Tanggal Unggah</th>
                <th scope="col">Status</th>
                <th scope="col">Keterangan Tolak</th>
                <th scope="col">Aksi Verifikator</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!reg.berkas || reg.berkas.length === 0">
                <td colspan="5" class="text-muted">Belum ada berkas yang diunggah pendaftar.</td>
              </tr>
              <tr v-for="doc in reg.berkas" :key="doc.id">
                <th scope="row">{{ doc.persyaratan?.nama || formatJenisBerkas(doc.jenisBerkas) }}</th>
                <td data-label="Tanggal Unggah">{{ formatTanggal(doc.uploadedAt, true) }}</td>
                <td data-label="Status">
                  <StatusBadge :status="doc.statusValidasi" kind="berkas" />
                </td>
                <td data-label="Keterangan Tolak">
                  {{ doc.keteranganTolak || '—' }}
                </td>
                <td data-label="Aksi">
                  <div class="flex flex-wrap gap-2">
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      @click="
                        previewDoc = {
                          title: doc.persyaratan?.nama || formatJenisBerkas(doc.jenisBerkas),
                          url: doc.filePath,
                        }
                      "
                    >
                      <Eye :size="14" aria-hidden="true" />
                      Lihat
                    </button>
                    <template v-if="doc.statusValidasi === 'MENUNGGU'">
                      <button
                        type="button"
                        class="btn btn-primary btn-sm"
                        :disabled="processingDocId === doc.id"
                        @click="validateDocValid(doc)"
                      >
                        <Check :size="14" aria-hidden="true" />
                        Valid
                      </button>
                      <button
                        type="button"
                        class="btn btn-danger btn-sm"
                        :disabled="processingDocId === doc.id"
                        @click="rejectDialogTarget = doc; rejectReason = doc.keteranganTolak || ''"
                      >
                        <X :size="14" aria-hidden="true" />
                        Tolak
                      </button>
                    </template>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <BaseDialog
      :open="Boolean(previewDoc)"
      :title="`Pratinjau: ${previewDoc?.title || ''}`"
      wide
      @close="previewDoc = null"
    >
      <div v-if="previewDoc" class="preview-box">
        <iframe
          v-if="previewDoc.url.toLowerCase().endsWith('.pdf')"
          :src="previewDoc.url"
          title="Dokumen PDF"
          class="preview-iframe"
        ></iframe>
        <img v-else :src="previewDoc.url" :alt="previewDoc.title" class="preview-img" />
      </div>
      <template #footer>
        <button type="button" class="btn btn-primary" @click="previewDoc = null">Tutup</button>
      </template>
    </BaseDialog>

    <BaseDialog
      :open="Boolean(rejectDialogTarget)"
      title="Tolak Berkas &amp; Isi Alasan"
      @close="rejectDialogTarget = null"
    >
      <form class="form-stack" @submit.prevent="confirmRejectDoc">
        <p class="text-sm text-muted">
          Dokumen: <strong>{{ formatJenisBerkas(rejectDialogTarget?.jenisBerkas || '') }}</strong>
        </p>
        <div class="field">
          <label for="reject-reason">
            Keterangan Penolakan <span class="required-mark" aria-hidden="true">*</span>
          </label>
          <textarea
            id="reject-reason"
            v-model="rejectReason"
            class="field-control"
            required
            placeholder="Contoh: Scan buram, mohon unggah ulang yang terlihat jelas."
          ></textarea>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="rejectDialogTarget = null">
            Batal
          </button>
          <button type="submit" class="btn btn-danger">Simpan Penolakan</button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="Boolean(daftarUlangModalMode)"
      :title="
        daftarUlangModalMode === 'BELUM_DAFTAR_ULANG'
          ? 'Minta Unggah Ulang Daftar Ulang'
          : 'Catat Peserta Mengundurkan Diri'
      "
      @close="daftarUlangModalMode = null"
    >
      <form
        class="form-stack"
        @submit.prevent="
          daftarUlangModalMode &&
            handleVerifyDaftarUlang(daftarUlangModalMode, daftarUlangAdminNote)
        "
      >
        <div class="field">
          <label for="du-admin-note">
            Catatan Panitia
            <span
              v-if="daftarUlangModalMode === 'BELUM_DAFTAR_ULANG'"
              class="required-mark"
              aria-hidden="true"
            >*</span>
          </label>
          <textarea
            id="du-admin-note"
            v-model="daftarUlangAdminNote"
            class="field-control"
            :required="daftarUlangModalMode === 'BELUM_DAFTAR_ULANG'"
            :placeholder="
              daftarUlangModalMode === 'BELUM_DAFTAR_ULANG'
                ? 'Contoh: Tanda tangan orang tua belum jelas, mohon unggah ulang.'
                : 'Contoh: Tidak melakukan daftar ulang sampai batas waktu / mundur.'
            "
          ></textarea>
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            @click="daftarUlangModalMode = null"
          >
            Batal
          </button>
          <button
            type="submit"
            :class="
              daftarUlangModalMode === 'MENGUNDURKAN_DIRI'
                ? 'btn btn-danger'
                : 'btn btn-primary'
            "
            :disabled="isUpdatingDaftarUlang"
          >
            Simpan Keputusan
          </button>
        </div>
      </form>
    </BaseDialog>
  </AppLayout>
</template>

<style scoped>
.detail-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-block-start: 4px solid var(--brand-primary);
}

.no-reg {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--brand-primary);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.9fr;
  gap: 1.25rem;
  align-items: start;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.bio-dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 0.9rem 1.15rem;
  margin: 0;
}

.bio-dl > div {
  min-inline-size: 0;
}

.bio-dl dt {
  font-size: 0.78rem;
  color: var(--text-muted);
  font-weight: 600;
}

.bio-dl dd {
  margin: 0.15rem 0 0;
  font-size: 0.93rem;
  font-weight: 500;
  overflow-wrap: anywhere;
}

.font-bold {
  font-weight: 700;
}

.preview-box {
  display: flex;
  justify-content: center;
}

.preview-img {
  max-block-size: 62dvh;
  object-fit: contain;
}

.preview-iframe {
  inline-size: 100%;
  block-size: 62dvh;
  border: 0;
}

@media (max-width: 960px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
