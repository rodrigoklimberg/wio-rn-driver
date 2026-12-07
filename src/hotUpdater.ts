import { HotUpdater } from '@hot-updater/react-native';
import { Alert } from 'react-native';
import Config from 'react-native-config';

function reportUpdateError(error: unknown) {
  console.error('[HotUpdater] Update error:', error);
  Alert.alert(
    'Update Error',
    'Failed to check for updates. The app will continue with the current version.',
  );
}

export const hotUpdater = HotUpdater.init({
  baseURL: Config.HOT_UPDATER_BASE_URL ?? '',
  requestHeaders: {
    'x-api-key': Config.HOT_UPDATER_API_KEY ?? '',
  },
  onError: reportUpdateError,
});
