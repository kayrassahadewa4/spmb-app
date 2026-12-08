import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { setForbiddenHandler, setUnauthorizedHandler } from './services/api';
import { useAuthStore } from './stores/auth';
import { useToastStore } from './stores/toast';
import './style.css';
import { initAccessibleValidation } from './utils/formValidation';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);

let handlingUnauthorized = false;
setUnauthorizedHandler((msg) => {
  const authStore = useAuthStore(pinia);
  const toastStore = useToastStore(pinia);
  authStore.logout();

  if (handlingUnauthorized) return;
  handlingUnauthorized = true;
  window.setTimeout(() => {
    handlingUnauthorized = false;
  }, 1500);

  const friendlyMsg =
    msg && msg !== 'Unauthorized'
      ? msg
      : 'Sesi login tidak berlaku atau akun dinonaktifkan. Silakan masuk kembali.';
  authStore.setSessionNotice(friendlyMsg);

  toastStore.show(friendlyMsg, 'warn');

  const current = router.currentRoute.value;
  if (current.path !== '/login' && current.path !== '/register') {
    void router.replace({
      path: '/login',
      query: {
        reason: 'expired',
        ...(current.meta.requiresAuth ? { redirect: current.fullPath } : {}),
      },
    });
  }
});

let handlingForbidden = false;
setForbiddenHandler(() => {
  if (handlingForbidden) return;
  handlingForbidden = true;
  window.setTimeout(() => {
    handlingForbidden = false;
  }, 1500);

  const authStore = useAuthStore(pinia);
  const toastStore = useToastStore(pinia);
  const current = router.currentRoute.value;
  const requiredRole = current.meta.role as string | undefined;

  void authStore.refreshMe().then((me) => {
    if (!me) return;
    if (requiredRole && me.role !== requiredRole) {
      const target = me.role === 'ADMIN' ? '/admin' : '/pendaftar';
      toastStore.show(
        `Sesi aktif Anda adalah ${me.role === 'ADMIN' ? 'Admin' : 'Pendaftar'}. Dialihkan ke portal yang sesuai.`,
        'info',
      );
      void router.replace(target);
    }
  });
});

initAccessibleValidation();
app.mount('#app');
