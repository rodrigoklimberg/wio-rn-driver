import { useQuery } from '@tanstack/react-query';
import api from '../../../lib/api';
import type { MyTripsResponse } from '../types';

export const useMyTrips = () => {
  return useQuery({
    queryKey: ['trips', 'my-trips'],
    queryFn: async () => {
      const response = await api.get<MyTripsResponse>('/my-trips');

      const sortedTrips = response.data.data.trips.sort((a, b) => {
        return new Date(a.trip_date!).getTime() - new Date(b.trip_date!).getTime();
      });

      return {
        trips: sortedTrips,
        total: response.data.data.total,
      };
    },
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60,
  });
};
