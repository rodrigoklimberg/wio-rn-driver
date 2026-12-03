import { useMutation } from '@tanstack/react-query';
import api from '../../../lib/api';
import { useAuthStore } from '../../../stores/auth-store';
import type { LoginRequest, LoginResponse } from '../types';

export const useLogin = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      const response = await api.post<LoginResponse>('/auth/login', credentials);
      return response.data.data;
    },
    onSuccess: (data) => {
      setAuth(data.token, data.driver, data.expires_at);
    },
  });
};
