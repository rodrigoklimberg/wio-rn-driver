import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../lib/api';

interface StartTripParams {
  tripId: string;
  latitude?: number;
  longitude?: number;
}

interface CancelTripParams {
  tripId: string;
}

export function useStartTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ tripId, latitude, longitude }: StartTripParams) => {
      const payload: Record<string, number> = {};
      if (latitude !== undefined) payload.latitude = latitude;
      if (longitude !== undefined) payload.longitude = longitude;
      const response = await api.post(`/trips/${tripId}/on-trip`, payload);
      return response.data;
    },
    onSuccess: (_, { tripId }) => {
      queryClient.invalidateQueries({ queryKey: ['trips', tripId] });
      queryClient.invalidateQueries({ queryKey: ['trips', 'my-trips'] });
    },
  });
}

export function useCancelTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ tripId }: CancelTripParams) => {
      const response = await api.post(`/trips/${tripId}/cancelled`);
      return response.data;
    },
    onSuccess: (_, { tripId }) => {
      queryClient.invalidateQueries({ queryKey: ['trips', tripId] });
      queryClient.invalidateQueries({ queryKey: ['trips', 'my-trips'] });
    },
  });
}

interface CompleteTripParams {
  tripId: string;
  delivery_pictures?: string[];
  signature?: string;
  signature_name?: string;
  latitude?: number;
  longitude?: number;
}

export function useCompleteTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      tripId,
      delivery_pictures,
      signature,
      signature_name,
      latitude,
      longitude,
    }: CompleteTripParams) => {
      const payload: Record<string, unknown> = {};
      if (delivery_pictures && delivery_pictures.length > 0)
        payload.delivery_pictures = delivery_pictures;
      if (signature) payload.signature = signature;
      if (signature_name) payload.signature_name = signature_name;
      if (latitude !== undefined) payload.latitude = latitude;
      if (longitude !== undefined) payload.longitude = longitude;
      const response = await api.post(`/trips/${tripId}/completed`, payload);
      return response.data;
    },
    onSuccess: (_, { tripId }) => {
      queryClient.invalidateQueries({ queryKey: ['trips', tripId] });
      queryClient.invalidateQueries({ queryKey: ['trips', 'my-trips'] });
    },
  });
}
