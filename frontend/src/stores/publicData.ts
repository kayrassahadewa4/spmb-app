import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { jalurApi, prodiApi } from '../services/api';
import type { JalurSeleksi, ProgramStudi } from '../types/spmb';

const CACHE_TTL_MS = 30_000;

export const usePublicDataStore = defineStore('publicData', () => {
  const jalurs = ref<JalurSeleksi[]>([]);
  const prodis = ref<ProgramStudi[]>([]);
  const loading = ref(false);
  const loaded = ref(false);
  const lastFetchedAt = ref(0);

  const totalKuota = computed(() =>
    prodis.value.reduce((acc, item) => acc + item.kuota, 0),
  );

  const totalSisaKuota = computed(() =>
    prodis.value.reduce((acc, item) => acc + (item.sisaKuota ?? item.kuota), 0),
  );

  function invalidate() {
    lastFetchedAt.value = 0;
  }

  async function ensureLoaded(force = false) {
    const isFresh =
      loaded.value && Date.now() - lastFetchedAt.value < CACHE_TTL_MS;
    if (loading.value || (isFresh && !force)) return;

    const showLoadingState = !loaded.value;
    if (showLoadingState) {
      loading.value = true;
    }

    try {
      const [jalurRes, prodiRes] = await Promise.all([
        jalurApi.listActive(),
        prodiApi.listActive(),
      ]);
      jalurs.value = jalurRes;
      prodis.value = prodiRes;
      loaded.value = true;
      lastFetchedAt.value = Date.now();
    } catch {
      // Tetap render struktur halaman meski API belum terjangkau
    } finally {
      loading.value = false;
    }
  }

  return {
    jalurs,
    prodis,
    loading,
    loaded,
    totalKuota,
    totalSisaKuota,
    invalidate,
    ensureLoaded,
  };
});
