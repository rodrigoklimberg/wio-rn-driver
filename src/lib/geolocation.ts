import { Platform, PermissionsAndroid } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import i18n from '../i18n';

export interface GpsCoords {
  latitude: number;
  longitude: number;
}

async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'ios') {
    const status = await Geolocation.requestAuthorization('whenInUse');
    return status === 'granted';
  }

  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: i18n.t('common.locationPermissionTitle'),
      message: i18n.t('common.locationPermissionMessage'),
      buttonPositive: i18n.t('common.allow'),
      buttonNegative: i18n.t('common.deny'),
    },
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export async function getCurrentPosition(
  timeoutMs = 8000,
): Promise<GpsCoords | null> {
  const hasPermission = await requestLocationPermission();
  if (!hasPermission) return null;

  return new Promise(resolve => {
    Geolocation.getCurrentPosition(
      pos =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      () => resolve(null),
      { timeout: timeoutMs, maximumAge: 60_000, enableHighAccuracy: true },
    );
  });
}
