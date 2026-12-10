import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type {
  LocationErrorHandler,
  LocationPosition,
  LocationProvider,
  LocationUpdateHandler,
} from '@/application/location/location_provider';

const trackingOptions: Location.LocationOptions = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 3000,
  distanceInterval: 10,
};

export class GpsLocationProvider implements LocationProvider {
  private subscription: Location.LocationSubscription | null = null;
  private stopped = false;

  async startTracking(
    onUpdate: LocationUpdateHandler,
    onError?: LocationErrorHandler,
  ): Promise<void> {
    if (this.subscription) return;
    if (Platform.OS === 'web' && !globalThis.isSecureContext) {
      throw new Error('O GPS no navegador exige HTTPS ou acesso por localhost.');
    }

    this.stopped = false;
    await this.ensureForegroundPermission();
    if (this.stopped) return;

    const initialPosition = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    if (this.stopped) return;
    onUpdate(toLocationPosition(initialPosition));
    if (this.stopped) return;

    const subscription = await Location.watchPositionAsync(
      trackingOptions,
      (position) => {
        if (!this.stopped) onUpdate(toLocationPosition(position));
      },
      (reason) => {
        if (!this.stopped) onError?.(new Error(reason));
      },
    );

    if (this.stopped) {
      subscription.remove();
    } else {
      this.subscription = subscription;
    }
  }

  async stopTracking(): Promise<void> {
    this.stopped = true;
    this.subscription?.remove();
    this.subscription = null;
  }

  async getCurrentPosition(): Promise<LocationPosition> {
    await this.ensureForegroundPermission();
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    return toLocationPosition(position);
  }

  private async ensureForegroundPermission(): Promise<void> {
    const currentPermission = await Location.getForegroundPermissionsAsync();
    const permission = currentPermission.granted
      ? currentPermission
      : await Location.requestForegroundPermissionsAsync();

    if (permission.granted) return;
    if (!permission.canAskAgain) {
      throw new Error(
        'A permissão de localização foi negada. Ative o acesso à localização nas configurações do dispositivo.',
      );
    }
    throw new Error('É necessário permitir o acesso à localização para iniciar o GPS.');
  }
}

function toLocationPosition(location: Location.LocationObject): LocationPosition {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracyMeters: location.coords.accuracy ?? undefined,
    timestamp: location.timestamp,
  };
}
