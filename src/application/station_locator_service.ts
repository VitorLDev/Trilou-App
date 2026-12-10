import { distanceInKm, StationMatcher } from '@/domain/station_matcher';
import type {
  LineStation,
  LocationMode,
  MatchedTripState,
  SimulationScenario,
} from '@/domain/types';
import type { LocationPosition } from '@/application/location/location_provider';

export interface TripTrackingState extends MatchedTripState {
  alertSent: boolean;
  locationMode: LocationMode;
  scenario?: SimulationScenario;
  position: LocationPosition;
  nearestStationId: number | null;
  distanceToNearestStationMeters: number | null;
}

export class StationLocatorService {
  private readonly matcher = new StationMatcher();
  private alertSent = false;

  constructor(
    private readonly stations: LineStation[],
    private readonly destinationStationId: number,
  ) {}

  reset(): void {
    this.matcher.reset();
    this.alertSent = false;
  }

  locate(
    position: LocationPosition,
    locationMode: LocationMode,
    scenario?: SimulationScenario,
  ): TripTrackingState {
    const stationPoints = this.stations.map((station) => ({
      stationId: station.stationId,
      latitude: station.latitude,
      longitude: station.longitude,
    }));
    const matchedState = this.matcher.observe(
      { latitude: position.latitude, longitude: position.longitude },
      stationPoints,
      this.destinationStationId,
      position.accuracyMeters === undefined ? undefined : position.accuracyMeters / 1000,
    );

    if (
      !this.alertSent &&
      matchedState.locationState !== 'undefined' &&
      matchedState.nextStationId === this.destinationStationId &&
      matchedState.confidence >= 70
    ) {
      this.alertSent = true;
    }

    const nearestStation = this.stations
      .map((station) => ({
        station,
        distance: distanceInKm(position, station),
      }))
      .sort((a, b) => a.distance - b.distance)[0];

    return {
      ...matchedState,
      alertSent: this.alertSent,
      locationMode,
      scenario,
      position,
      nearestStationId: nearestStation?.station.stationId ?? null,
      distanceToNearestStationMeters: nearestStation
        ? nearestStation.distance * 1000
        : null,
    };
  }
}
