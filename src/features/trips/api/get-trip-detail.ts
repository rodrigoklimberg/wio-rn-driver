import { useQuery } from '@tanstack/react-query';
import api from '../../../lib/api';
import type { TripDetailResponse } from '../types';

export function useTripDetail(tripId: string) {
  return useQuery({
    queryKey: ['trips', tripId],
    queryFn: async () => {
      const response = await api.get<TripDetailResponse>(`/trips/${tripId}`);
      return response.data.data;
    },
    enabled: !!tripId,
    staleTime: 1000 * 60 * 2,
  });
}
