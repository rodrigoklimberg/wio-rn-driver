import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

export const storage = createMMKV({ id: 'wio-driver' });

// Adapter para el middleware `persist` de Zustand sobre MMKV (síncrono).
export const zustandMMKVStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

// Token guardado aparte para el interceptor de axios (equivalente a
// localStorage.getItem('token') en la versión web).
const TOKEN_KEY = 'token';
export const tokenStorage = {
  get: (): string | null => storage.getString(TOKEN_KEY) ?? null,
  set: (token: string) => storage.set(TOKEN_KEY, token),
  remove: () => storage.remove(TOKEN_KEY),
};
