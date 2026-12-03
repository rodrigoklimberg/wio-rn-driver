import { useMemo } from 'react';
import { env } from '../../../config/env';

export type DecaStatus = 'idle' | 'ready';

interface UseDecaResult {
  status: DecaStatus;
  url: string | null;
}

const isBlobUrl = (url: string) => /^blob:/i.test(url);
const isAbsoluteUrl = (url: string) => /^https?:\/\//i.test(url);

export const useDeca = (
  decaUrl: string | null | undefined,
  tripId?: string | number | null,
): UseDecaResult => {
  return useMemo(() => {
    if (!decaUrl || decaUrl.trim() === '') {
      return { status: 'idle' as const, url: null };
    }

    if (isBlobUrl(decaUrl)) {
      if (!tripId) return { status: 'idle' as const, url: null };
      return {
        status: 'ready' as const,
        url: `${env.apiBaseUrl}/trips/${tripId}/deca`,
      };
    }

    const resolved = isAbsoluteUrl(decaUrl)
      ? decaUrl
      : `${env.apiBaseUrl}${decaUrl}`;

    return { status: 'ready' as const, url: resolved };
  }, [decaUrl, tripId]);
};
