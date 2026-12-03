import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../lib/api';

interface CreateDecaParams {
  orderId: number;
  origin: string;
  destination: string;
  weight: number;
}

export function useCreateDecaCustom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, ...payload }: CreateDecaParams) => {
      const response = await api.post(`/orders/${orderId}/deca-trips`, payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}
