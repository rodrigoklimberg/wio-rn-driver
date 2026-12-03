import Config from 'react-native-config';

// Equivalente a import.meta.env de la versión web (Vite), ahora vía
// react-native-config que lee el fichero .env en tiempo de build.
// Cambiar de entorno: ENVFILE=.env.production npm run android

const DEFAULT_API_BASE_URL = 'https://bmarsol.zhintek.cloud/api/witruck';
const DEFAULT_MAP_TILE_URL =
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_PHOTON_URL = 'https://photon.komoot.io/api/';
const DEFAULT_CONFIG_BASE_URL =
  'https://app-config-backoffice.zhintek.workers.dev/api/v1/config';

export const env = {
  apiBaseUrl: Config.API_BASE_URL ?? DEFAULT_API_BASE_URL,
  configBaseUrl: Config.CONFIG_BASE_URL ?? DEFAULT_CONFIG_BASE_URL,
  configApiKey: Config.CONFIG_API_KEY ?? '',
  mapTileUrl: Config.MAP_TILE_URL ?? DEFAULT_MAP_TILE_URL,
  mapboxToken: Config.MAPBOX_TOKEN ?? null,
  brandId: Config.BRAND_ID ?? 'default',
  photonUrl: Config.PHOTON_URL ?? DEFAULT_PHOTON_URL,
} as const;
