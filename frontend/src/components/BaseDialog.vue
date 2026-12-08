<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { onMounted, ref, useId, watch } from 'vue';
import { attachDialogLightDismissFallback } from '../utils/formValidation';

const props = defineProps<{
  open: boolean;
  title: string;
  wide?: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const titleId = useId();

onMounted(() => {
  const el = dialogRef.value;
  if (!el) return;
  attachDialogLightDismissFallback(el);

  el.addEventListener('close', () => {
    if (props.open) {
      emit('close');
    }
  });

  if (props.open && !el.open) {
    el.showModal();
  }
});

watch(
  () => props.open,
  (isOpen) => {
    const el = dialogRef.value;
    if (!el) return;
    if (isOpen && !el.open) {
      el.showModal();
    } else if (!isOpen && el.open) {
      el.close();
    }
  },
);
</script>

<template>
  <dialog
    ref="dialogRef"
    class="spmb-dialog"
    :class="{ 'spmb-dialog-wide': wide }"
    closedby="any"
    :aria-labelledby="titleId"
  >
    <div class="dialog-header">
      <h2 :id="titleId">{{ title }}</h2>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        aria-label="Tutup dialog"
        @click="emit('close')"
      >
        <X :size="18" aria-hidden="true" />
      </button>
    </div>
    <div class="dialog-body">
      <slot />
    </div>
    <div v-if="$slots.footer" class="dialog-footer">
      <slot name="footer" />
    </div>
  </dialog>
</template>
