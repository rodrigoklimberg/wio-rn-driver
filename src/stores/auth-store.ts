import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuthState, Driver } from '../features/auth/types';
import { zustandMMKVStorage, tokenStorage } from '../lib/storage';

interface AuthStore extends AuthState {
  setAuth: (token: string, driver: Driver, expiresAt: string) => void;
  clearAuth: () => void;
  isTokenExpired: () => boolean;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      token: null,
      driver: null,
      expiresAt: null,
      isAuthenticated: false,

      setAuth: (token: string, driver: Driver, expiresAt: string) => {
        tokenStorage.set(token);
        set({
          token,
          driver,
          expiresAt,
          isAuthenticated: true,
        });
      },

      clearAuth: () => {
        tokenStorage.remove();
        set({
          token: null,
          driver: null,
          expiresAt: null,
          isAuthenticated: false,
        });
      },

      isTokenExpired: () => {
        const { expiresAt } = get();
        if (!expiresAt) return true;
        return new Date(expiresAt) <= new Date();
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => zustandMMKVStorage),
      partialize: (state) => ({
        token: state.token,
        driver: state.driver,
        expiresAt: state.expiresAt,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
