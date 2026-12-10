import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { StationMatcher } from '@/domain/station_matcher';
import {
  endTripNotificationSession,
  getActiveTripNotificationSession,
  notifyTripProgress,
} from '@/infrastructure/notifications/trip_notifications';

export const backgroundTripTaskName = 'trilou-background-trip-tracking';

export interface BackgroundTripStartResult {
  started: boolean;
  message?: string;
}

if (Platform.OS !== 'web') {
  TaskManager.defineTask(backgroundTripTaskName, async ({ data, error }) => {
    if (error) {
      console.error('Falha ao receber localização em segundo plano:', error.message);
      return;
    }
    if (!isLocationTaskData(data)) return;

    const session = await getActiveTripNotificationSession();
    if (!session) return;

    const matcher = new StationMatcher();
    const stationPoints = session.stations.map((station) => ({
      stationId: station.stationId,
      latitude: station.latitude,
      longitude: station.longitude,
    }));

    for (const location of data.locations) {
      const state = matcher.observe(
        { latitude: location.coords.latitude, longitude: location.coords.longitude },
        stationPoints,
        session.destinationStationId,
        location.coords.accuracy === null ? undefined : location.coords.accuracy / 1000,
      );
      await notifyTripProgress(
        {
          alertSent:
            state.locationState !== 'undefined' &&
            state.nextStationId === session.destinationStationId &&
            state.confidence >= 70,
          destinationReached: state.destinationReached,
        },
        session.destinationStationId,
        session.destinationName,
      );

      if (state.destinationReached) {
        await Location.stopLocationUpdatesAsync(backgroundTripTaskName);
        await endTripNotificationSession();
        break;
      }
    }
  });
}

export async function hasBackgroundLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const permission = await Location.getBackgroundPermissionsAsync();
  return permission.granted;
}

export async function startBackgroundTripTracking(): Promise<BackgroundTripStartResult> {
  if (Platform.OS === 'web') {
    return { started: false, message: 'A localização em segundo plano não está disponível na web.' };
  }

  const currentPermission = await Location.getBackgroundPermissionsAsync();
  const permission = currentPermission.granted
    ? currentPermission
    : await Location.requestBackgroundPermissionsAsync();

  if (!permission.granted) {
    return {
      started: false,
      message: permission.canAskAgain
        ? 'A localização em segundo plano não foi autorizada. Os alertas funcionarão somente com o app aberto.'
        : 'Ative a permissão de localização em segundo plano nas configurações do dispositivo para receber alertas com o app minimizado.',
    };
  }

  if (await Location.hasStartedLocationUpdatesAsync(backgroundTripTaskName)) {
    await Location.stopLocationUpdatesAsync(backgroundTripTaskName);
  }

  await Location.startLocationUpdatesAsync(backgroundTripTaskName, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 3000,
    distanceInterval: 10,
    showsBackgroundLocationIndicator: true,
    ...(Platform.OS === 'android'
      ? {
          foregroundService: {
            notificationTitle: 'Trilou acompanhando sua viagem',
            notificationBody: 'A localização está ativa para avisar sobre sua próxima estação.',
            notificationColor: '#087F5B',
            killServiceOnDestroy: false,
          },
        }
      : {}),
  });

  return { started: true };
}

export async function stopBackgroundTripTracking(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (await Location.hasStartedLocationUpdatesAsync(backgroundTripTaskName)) {
    await Location.stopLocationUpdatesAsync(backgroundTripTaskName);
  }
}

function isLocationTaskData(data: unknown): data is { locations: Location.LocationObject[] } {
  if (typeof data !== 'object' || data === null || !('locations' in data)) return false;
  return Array.isArray(data.locations);
}
