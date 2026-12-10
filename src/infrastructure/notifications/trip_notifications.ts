import {
  AndroidImportance,
  AndroidNotificationPriority,
  IosAuthorizationStatus,
} from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import type { LineStation } from '@/domain/types';
import { trilouDatabaseName } from '@/infrastructure/database/client';

const notificationChannelId = 'trip-alerts';
const sessionTable = 'trip_notification_state';

export interface TripNotificationSession {
  stations: LineStation[];
  destinationStationId: number;
  destinationName: string;
  active: boolean;
}

export function configureTripNotifications(): void {
  if (Platform.OS === 'web') return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
      priority: AndroidNotificationPriority.MAX,
    }),
  });
}

export async function requestTripNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(notificationChannelId, {
      name: 'Alertas da viagem',
      description: 'Avisos para se preparar para descer e sobre a chegada ao destino.',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default',
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!isNotificationPermissionGranted(permission) && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  }
  return isNotificationPermissionGranted(permission);
}

export async function beginTripNotificationSession(
  stations: LineStation[],
  destinationStationId: number,
): Promise<void> {
  const destination = stations.find((station) => station.stationId === destinationStationId);
  if (!destination) {
    throw new Error('O destino selecionado não está na rota da viagem.');
  }

  const db = await SQLite.openDatabaseAsync(trilouDatabaseName);
  try {
    await ensureSessionTable(db);
    await db.runAsync(
      `INSERT INTO ${sessionTable} (
         id, stations_json, destination_station_id, destination_name, active,
         preparation_sent, arrival_sent
       ) VALUES (1, ?, ?, ?, 1, 0, 0)
       ON CONFLICT(id) DO UPDATE SET
         stations_json = excluded.stations_json,
         destination_station_id = excluded.destination_station_id,
         destination_name = excluded.destination_name,
         active = 1,
         preparation_sent = 0,
         arrival_sent = 0`,
      [JSON.stringify(stations), destinationStationId, destination.stationName],
    );
  } finally {
    await db.closeAsync();
  }
}

export async function getActiveTripNotificationSession(): Promise<TripNotificationSession | null> {
  const db = await SQLite.openDatabaseAsync(trilouDatabaseName);
  try {
    await ensureSessionTable(db);
    const row = await db.getFirstAsync<{
      stations_json: string;
      destination_station_id: number;
      destination_name: string;
      active: number;
    }>(
      `SELECT stations_json, destination_station_id, destination_name, active
       FROM ${sessionTable} WHERE id = 1 AND active = 1`,
    );
    if (!row) return null;

    return {
      stations: parseStations(row.stations_json),
      destinationStationId: row.destination_station_id,
      destinationName: row.destination_name,
      active: row.active === 1,
    };
  } finally {
    await db.closeAsync();
  }
}

export async function notifyTripProgress(
  state: { alertSent: boolean; destinationReached: boolean },
  destinationStationId: number,
  destinationName: string,
): Promise<void> {
  if (state.destinationReached) {
    await sendTripNotificationOnce('arrival', destinationStationId, destinationName);
  } else if (state.alertSent) {
    await sendTripNotificationOnce('preparation', destinationStationId, destinationName);
  }
}

export async function endTripNotificationSession(): Promise<void> {
  const db = await SQLite.openDatabaseAsync(trilouDatabaseName);
  try {
    await ensureSessionTable(db);
    await db.runAsync(`UPDATE ${sessionTable} SET active = 0 WHERE id = 1`);
  } finally {
    await db.closeAsync();
  }
}

async function sendTripNotificationOnce(
  milestone: 'preparation' | 'arrival',
  destinationStationId: number,
  destinationName: string,
): Promise<void> {
  if (Platform.OS === 'web') return;

  const permission = await Notifications.getPermissionsAsync();
  if (!isNotificationPermissionGranted(permission)) return;

  const sentColumn = milestone === 'preparation' ? 'preparation_sent' : 'arrival_sent';
  const db = await SQLite.openDatabaseAsync(trilouDatabaseName);
  let claimed = false;
  try {
    await ensureSessionTable(db);
    const result = await db.runAsync(
      `UPDATE ${sessionTable} SET ${sentColumn} = 1
       WHERE id = 1 AND active = 1 AND ${sentColumn} = 0`,
    );
    claimed = result.changes > 0;
  } finally {
    await db.closeAsync();
  }
  if (!claimed) return;

  const isArrival = milestone === 'arrival';
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: isArrival ? 'Destino alcançado' : 'Prepare-se para descer',
        body: isArrival
          ? `Você chegou a ${destinationName}.`
          : `A próxima estação é ${destinationName}.`,
        data: { milestone, destinationStationId },
        sound: 'default',
        priority: AndroidNotificationPriority.MAX,
        ...(Platform.OS === 'android' ? { channelId: notificationChannelId } : {}),
      },
      trigger: null,
    });
  } catch (error) {
    const retryDb = await SQLite.openDatabaseAsync(trilouDatabaseName);
    try {
      await retryDb.runAsync(
        `UPDATE ${sessionTable} SET ${sentColumn} = 0
         WHERE id = 1 AND ${sentColumn} = 1`,
      );
    } finally {
      await retryDb.closeAsync();
    }
    throw error;
  }
}

async function ensureSessionTable(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS ${sessionTable} (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      stations_json TEXT NOT NULL,
      destination_station_id INTEGER NOT NULL,
      destination_name TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 0,
      preparation_sent INTEGER NOT NULL DEFAULT 0,
      arrival_sent INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function isNotificationPermissionGranted(
  permission: Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>,
): boolean {
  return permission.granted ||
    permission.ios?.status === IosAuthorizationStatus.PROVISIONAL ||
    permission.ios?.status === IosAuthorizationStatus.EPHEMERAL;
}

function parseStations(serializedStations: string): LineStation[] {
  const stations: unknown = JSON.parse(serializedStations);
  if (!Array.isArray(stations) || !stations.every(isLineStation)) {
    throw new Error('Os dados persistidos da rota estão inválidos.');
  }
  return stations;
}

function isLineStation(station: unknown): station is LineStation {
  return typeof station === 'object' &&
    station !== null &&
    'stationId' in station &&
    typeof station.stationId === 'number' &&
    'stationName' in station &&
    typeof station.stationName === 'string' &&
    'sequenceOrder' in station &&
    typeof station.sequenceOrder === 'number' &&
    'directionId' in station &&
    (station.directionId === '0' || station.directionId === '1') &&
    'latitude' in station &&
    typeof station.latitude === 'number' &&
    'longitude' in station &&
    typeof station.longitude === 'number';
}
