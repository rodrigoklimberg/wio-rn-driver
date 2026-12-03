import { useMemo } from 'react';
import { COLORS } from '../styles/colors';
import { useServerConfigStore } from '../stores/server-config-store';

export function useColors() {
  const config = useServerConfigStore((s) => s.config);

  return useMemo(() => {
    if (!config?.primaryColor && !config?.secondaryColor) return COLORS;
    return {
      ...COLORS,
      primary: {
        ...COLORS.primary,
        ...(config.primaryColor ? { main: config.primaryColor } : {}),
        ...(config.secondaryColor ? { dark: config.secondaryColor } : {}),
      },
    };
  }, [config?.primaryColor, config?.secondaryColor]);
}
