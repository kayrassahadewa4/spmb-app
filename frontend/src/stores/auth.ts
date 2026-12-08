import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { ApiError, authApi } from '../services/api';
import type { UserAccount } from '../types/spmb';

const TOKEN_KEY = 'spmb_token';
const USER_KEY = 'spmb_user';

function readInitialToken(): string | null {
  const tabToken = sessionStorage.getItem(TOKEN_KEY);
  if (tabToken) return tabToken;
  const sharedToken = localStorage.getItem(TOKEN_KEY);
  if (sharedToken) {
    sessionStorage.setItem(TOKEN_KEY, sharedToken);
    const sharedUser = localStorage.getItem(USER_KEY);
    if (sharedUser) sessionStorage.setItem(USER_KEY, sharedUser);
  }
  return sharedToken;
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(readInitialToken());
  const user = ref<UserAccount | null>(readSavedUser());
  const loading = ref(false);
  const sessionVerified = ref(false);
  const sessionNotice = ref<string | null>(null);
  let verifyInFlight: Promise<boolean> | null = null;

  function readSavedUser(): UserAccount | null {
    const raw = sessionStorage.getItem(USER_KEY) ?? localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserAccount;
    } catch {
      return null;
    }
  }

  const isAuthenticated = computed(() => Boolean(token.value && user.value));
  const isAdmin = computed(() => user.value?.role === 'ADMIN');
  const isPendaftar = computed(() => user.value?.role === 'PENDAFTAR');

  function setSession(accessToken: string, userData: UserAccount) {
    token.value = accessToken;
    user.value = userData;
    sessionVerified.value = true;
    sessionNotice.value = null;
    sessionStorage.setItem(TOKEN_KEY, accessToken);
    sessionStorage.setItem(USER_KEY, JSON.stringify(userData));
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
  }

  function setSessionNotice(message: string | null) {
    sessionNotice.value = message;
  }

  async function login(email: string, password: string) {
    loading.value = true;
    try {
      const res = await authApi.login({ email, password });
      setSession(res.accessToken, res.user);
      return res.user;
    } finally {
      loading.value = false;
    }
  }

  async function register(email: string, password: string) {
    loading.value = true;
    try {
      const res = await authApi.register({ email, password });
      setSession(res.accessToken, res.user);
      return res.user;
    } finally {
      loading.value = false;
    }
  }

  async function refreshMe() {
    if (!token.value) return null;
    try {
      const me = await authApi.me();
      if (!me.isActive) {
        sessionNotice.value = 'Akun Anda sedang dinonaktifkan oleh administrator.';
        logout();
        return null;
      }
      user.value = me;
      sessionVerified.value = true;
      sessionStorage.setItem(USER_KEY, JSON.stringify(me));
      if (localStorage.getItem(TOKEN_KEY) === token.value) {
        localStorage.setItem(USER_KEY, JSON.stringify(me));
      }
      return me;
    } catch {
      logout();
      return null;
    }
  }

  async function ensureVerifiedSession(): Promise<boolean> {
    if (!token.value) {
      sessionVerified.value = false;
      return false;
    }
    if (sessionVerified.value && user.value) {
      return true;
    }
    if (verifyInFlight) {
      return verifyInFlight;
    }

    verifyInFlight = (async () => {
      try {
        const me = await authApi.me(true);
        if (!me.isActive) {
          sessionNotice.value = 'Akun Anda sedang dinonaktifkan oleh administrator.';
          logout();
          return false;
        }
        user.value = me;
        sessionVerified.value = true;
        sessionNotice.value = null;
        sessionStorage.setItem(USER_KEY, JSON.stringify(me));
        if (localStorage.getItem(TOKEN_KEY) === token.value) {
          localStorage.setItem(USER_KEY, JSON.stringify(me));
        }
        return true;
      } catch (err) {
        if (
          err instanceof ApiError &&
          (err.status === 401 || err.status === 403 || err.status === 404)
        ) {
          sessionNotice.value = err.message;
          logout();
          return false;
        }
        return Boolean(token.value && user.value);
      } finally {
        verifyInFlight = null;
      }
    })();

    return verifyInFlight;
  }

  function logout() {
    const currentToken = token.value;
    token.value = null;
    user.value = null;
    sessionVerified.value = false;
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    if (!currentToken || localStorage.getItem(TOKEN_KEY) === currentToken) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }

  return {
    token,
    user,
    loading,
    sessionVerified,
    sessionNotice,
    isAuthenticated,
    isAdmin,
    isPendaftar,
    login,
    register,
    refreshMe,
    ensureVerifiedSession,
    setSessionNotice,
    logout,
  };
});
