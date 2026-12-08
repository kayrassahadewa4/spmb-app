import { defineStore } from 'pinia';
import { ref } from 'vue';

export type ToastType = 'success' | 'error' | 'info' | 'warn';

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastItem[]>([]);
  const politeAnnouncement = ref('');
  const assertiveAnnouncement = ref('');
  let counter = 1;

  function show(message: string, type: ToastType = 'info', durationMs = 4500) {
    const id = counter++;
    items.value.push({ id, type, message });

    if (type === 'error') {
      assertiveAnnouncement.value = '';
      requestAnimationFrame(() => {
        assertiveAnnouncement.value = message;
      });
    } else {
      politeAnnouncement.value = '';
      requestAnimationFrame(() => {
        politeAnnouncement.value = message;
      });
    }

    if (durationMs > 0) {
      window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
    }
  }

  function dismiss(id: number) {
    items.value = items.value.filter((item) => item.id !== id);
  }

  return {
    items,
    politeAnnouncement,
    assertiveAnnouncement,
    show,
    dismiss,
  };
});
