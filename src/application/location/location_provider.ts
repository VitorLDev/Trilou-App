export interface LocationPosition {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  timestamp: number;
}

export type LocationUpdateHandler = (position: LocationPosition) => void;
export type LocationErrorHandler = (error: Error) => void;

export interface LocationProvider {
  startTracking(
    onUpdate: LocationUpdateHandler,
    onError?: LocationErrorHandler,
  ): Promise<void>;
  stopTracking(): Promise<void>;
  getCurrentPosition(): Promise<LocationPosition>;
}
