import { nextTick } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import PublicLayout from '../components/PublicLayout.vue';
import { useAuthStore } from '../stores/auth';
import type { Role } from '../types/spmb';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 };
  },
  routes: [
    {
      path: '/',
      name: 'intro',
      component: () => import('../views/public/IntroView.vue'),
      meta: {
        title: 'SPMB SMK Tunas Media | Halaman Pembuka Aplikasi',
        navOrder: 1,
      },
    },
    {
      path: '/beranda',
      component: PublicLayout,
      children: [
        {
          path: '',
          name: 'beranda',
          component: () => import('../views/public/BerandaView.vue'),
          meta: {
            title: 'Beranda | SPMB SMK Tunas Media',
            navOrder: 2,
          },
        },
        {
          path: '/jurusan',
          name: 'jurusan',
          component: () => import('../views/public/JurusanView.vue'),
          meta: {
            title: 'Jurusan SMK | SPMB SMK Tunas Media',
            navOrder: 3,
          },
        },
        {
          path: '/jurusan/:id',
          name: 'jurusan-detail',
          component: () => import('../views/public/JurusanDetailView.vue'),
          meta: {
            title: 'Detail Jurusan SMK | SPMB SMK Tunas Media',
            navOrder: 3,
          },
        },
        {
          path: '/jalur',
          name: 'jalur',
          component: () => import('../views/public/JalurView.vue'),
          meta: {
            title: 'Jalur Seleksi | SPMB SMK Tunas Media',
            navOrder: 4,
          },
        },
        {
          path: '/panduan',
          name: 'panduan',
          component: () => import('../views/public/PanduanView.vue'),
          meta: {
            title: 'Panduan & FAQ | SPMB SMK Tunas Media',
            navOrder: 5,
          },
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/public/LoginView.vue'),
      meta: {
        title: 'Masuk Portal | SPMB SMK Tunas Media',
        guestOnly: true,
        navOrder: 6,
      },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/public/RegisterView.vue'),
      meta: {
        title: 'Daftar Akun Pendaftar | SPMB SMK Tunas Media',
        guestOnly: true,
        navOrder: 6,
      },
    },

    // Portal Pendaftar
    {
      path: '/pendaftar',
      name: 'pendaftar-dashboard',
      component: () => import('../views/pendaftar/PendaftarDashboardView.vue'),
      meta: {
        requiresAuth: true,
        role: 'PENDAFTAR' as Role,
        title: 'Beranda Pendaftar | SPMB SMK Tunas Media',
        heading: 'Beranda Pendaftar',
        navOrder: 10,
      },
    },
    {
      path: '/pendaftar/biodata',
      name: 'pendaftar-biodata',
      component: () => import('../views/pendaftar/BiodataView.vue'),
      meta: {
        requiresAuth: true,
        role: 'PENDAFTAR' as Role,
        title: 'Biodata Diri | SPMB SMK Tunas Media',
        heading: 'Biodata Diri Pendaftar',
        navOrder: 11,
      },
    },
    {
      path: '/pendaftar/daftar',
      name: 'pendaftar-daftar',
      component: () => import('../views/pendaftar/PendaftaranWizardView.vue'),
      meta: {
        requiresAuth: true,
        role: 'PENDAFTAR' as Role,
        title: 'Pilih Jalur & Jurusan | SPMB SMK Tunas Media',
        heading: 'Pilih Jalur & Jurusan',
        navOrder: 12,
      },
    },
    {
      path: '/pendaftar/berkas',
      name: 'pendaftar-berkas',
      component: () => import('../views/pendaftar/BerkasView.vue'),
      meta: {
        requiresAuth: true,
        role: 'PENDAFTAR' as Role,
        title: 'Unggah Berkas | SPMB SMK Tunas Media',
        heading: 'Berkas Persyaratan',
        navOrder: 13,
      },
    },
    {
      path: '/pendaftar/pembayaran',
      name: 'pendaftar-pembayaran',
      component: () => import('../views/pendaftar/PembayaranView.vue'),
      meta: {
        requiresAuth: true,
        role: 'PENDAFTAR' as Role,
        title: 'Pembayaran Pendaftaran | SPMB SMK Tunas Media',
        heading: 'Pembayaran & Invoice',
        navOrder: 14,
      },
    },
    {
      path: '/pendaftar/hasil',
      name: 'pendaftar-hasil',
      component: () => import('../views/pendaftar/KartuDanHasilView.vue'),
      meta: {
        requiresAuth: true,
        role: 'PENDAFTAR' as Role,
        title: 'Kartu Peserta & Pengumuman | SPMB SMK Tunas Media',
        heading: 'Kartu Peserta & Hasil Seleksi',
        navOrder: 15,
      },
    },

    // Portal Admin
    {
      path: '/admin',
      name: 'admin-dashboard',
      component: () => import('../views/admin/AdminDashboardView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Dashboard Admin | SPMB SMK Tunas Media',
        heading: 'Dashboard Panitia SPMB',
        navOrder: 20,
      },
    },
    {
      path: '/admin/pendaftaran',
      name: 'admin-pendaftaran',
      component: () => import('../views/admin/AdminPendaftarListView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Data & Verifikasi Pendaftar | SPMB SMK Tunas Media',
        heading: 'Data & Verifikasi Pendaftar',
        navOrder: 21,
      },
    },
    {
      path: '/admin/pendaftaran/:id',
      name: 'admin-pendaftaran-detail',
      component: () => import('../views/admin/AdminPendaftarDetailView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Detail Verifikasi Pendaftar | SPMB SMK Tunas Media',
        heading: 'Detail & Verifikasi Berkas Pendaftar',
        navOrder: 22,
      },
    },
    {
      path: '/admin/pembayaran',
      name: 'admin-pembayaran',
      component: () => import('../views/admin/AdminPembayaranView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Verifikasi Pembayaran | SPMB SMK Tunas Media',
        heading: 'Verifikasi Pembayaran',
        navOrder: 23,
      },
    },
    {
      path: '/admin/nilai',
      name: 'admin-nilai',
      component: () => import('../views/admin/AdminNilaiKelulusanView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Nilai & Kelulusan | SPMB SMK Tunas Media',
        heading: 'Nilai Seleksi & Kelulusan',
        navOrder: 24,
      },
    },
    {
      path: '/admin/jalur',
      name: 'admin-jalur',
      component: () => import('../views/admin/AdminJalurView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Manajemen Jalur Seleksi | SPMB SMK Tunas Media',
        heading: 'Manajemen Jalur Seleksi',
        navOrder: 25,
      },
    },
    {
      path: '/admin/prodi',
      name: 'admin-prodi',
      component: () => import('../views/admin/AdminProdiView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Manajemen Jurusan | SPMB SMK Tunas Media',
        heading: 'Manajemen Jurusan SMK',
        navOrder: 26,
      },
    },
    {
      path: '/admin/persyaratan',
      name: 'admin-persyaratan',
      component: () => import('../views/admin/AdminPersyaratanView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Manajemen Persyaratan | SPMB SMK Tunas Media',
        heading: 'Manajemen Persyaratan Berkas',
        navOrder: 27,
      },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('../views/admin/AdminUsersView.vue'),
      meta: {
        requiresAuth: true,
        role: 'ADMIN' as Role,
        title: 'Manajemen Pengguna | SPMB SMK Tunas Media',
        heading: 'Manajemen Akun Pengguna',
        navOrder: 27,
      },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/beranda',
    },
  ],
});

let pendingTransitionFinish: (() => void) | null = null;
let activeTransition: ViewTransition | null = null;

function supportsDirectionalViewTransitions(): boolean {
  return (
    typeof document !== 'undefined' &&
    'startViewTransition' in document &&
    typeof CSS !== 'undefined' &&
    CSS.supports('selector(:active-view-transition-type(forward))')
  );
}

router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  if (authStore.token) {
    await authStore.ensureVerifiedSession();
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return authStore.isAdmin ? '/admin' : '/pendaftar';
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      path: '/login',
      query: {
        redirect: to.fullPath,
        ...(authStore.sessionNotice ? { reason: 'expired' } : {}),
      },
    };
  }

  const requiredRole = to.meta.role as Role | undefined;
  if (requiredRole && authStore.user?.role !== requiredRole) {
    return authStore.isAdmin ? '/admin' : '/pendaftar';
  }

  return true;
});

router.beforeResolve((to, from, next) => {
  if (pendingTransitionFinish) {
    pendingTransitionFinish();
    pendingTransitionFinish = null;
  }

  if (
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function' ||
    !from.name ||
    to.path === from.path
  ) {
    activeTransition = null;
    next();
    return;
  }

  const fromOrder = Number(from.meta.navOrder ?? 0);
  const toOrder = Number(to.meta.navOrder ?? 0);
  const direction = toOrder < fromOrder ? 'backward' : 'forward';

  const runUpdate = () =>
    new Promise<void>((resolve) => {
      pendingTransitionFinish = resolve;
      next();
    });

  try {
    if (supportsDirectionalViewTransitions()) {
      const startWithTypes = document.startViewTransition.bind(document) as unknown as (
        options: { update: () => Promise<void>; types: string[] },
      ) => ViewTransition;
      activeTransition = startWithTypes({
        update: runUpdate,
        types: [direction],
      });
    } else {
      activeTransition = document.startViewTransition(runUpdate);
    }
  } catch {
    pendingTransitionFinish = null;
    activeTransition = null;
    next();
  }
});

router.afterEach(async () => {
  const title = (router.currentRoute.value.meta.title as string) || 'SPMB SMK Tunas Media';
  document.title = title;

  await nextTick();
  if (pendingTransitionFinish) {
    pendingTransitionFinish();
    pendingTransitionFinish = null;
  }

  const currentTransition = activeTransition;
  activeTransition = null;

  const focusMain = () => {
    const mainEl = document.getElementById('main-content');
    mainEl?.focus({ preventScroll: true });
  };

  if (currentTransition?.finished) {
    void currentTransition.finished.catch(() => {}).finally(focusMain);
  } else {
    focusMain();
  }
});

router.onError(() => {
  if (pendingTransitionFinish) {
    pendingTransitionFinish();
    pendingTransitionFinish = null;
  }
  activeTransition = null;
});

export default router;
