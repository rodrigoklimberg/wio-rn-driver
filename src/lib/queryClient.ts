import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutos
      gcTime: 24 * 60 * 60 * 1000, // 24 horas - mantener en cache para offline
      // TODO(migración): la detección online/offline con navigator.onLine
      // se reemplaza por @react-native-community/netinfo en una etapa posterior.
      retry: (failureCount) => failureCount < 2,
      refetchOnMount: 'always',
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: (failureCount) => failureCount < 1,
      networkMode: 'offlineFirst',
    },
  },
});
