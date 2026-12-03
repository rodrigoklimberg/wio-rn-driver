import axios from 'axios';
import { tokenStorage } from './storage';
import { useAuthStore } from '../stores/auth-store';
import { env } from '../config/env';

// Códigos de éxito que devuelve la API en el campo `code` (200 OK, 201 Created)
const SUCCESS_CODES = [200, 201];

const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30000, // 30 segundos para uploads de fotos
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token automáticamente
api.interceptors.request.use(
  (config) => {
    const token = tokenStorage.get();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para manejar respuestas y errores
api.interceptors.response.use(
  (response) => {
    if (response.data?.code && !SUCCESS_CODES.includes(response.data.code)) {
      return Promise.reject({
        response: {
          data: response.data,
          status: response.data.code,
        },
      });
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido: limpiar auth. El RootNavigator reacciona
      // al cambio de isAuthenticated y vuelve al login (equivalente a la
      // redirección window.location.href = '/login' de la versión web).
      useAuthStore.getState().clearAuth();
    }
    return Promise.reject(error);
  }
);

export const setBaseUrl = (baseUrl: string) => {
  api.defaults.baseURL = baseUrl;
};

export default api;
