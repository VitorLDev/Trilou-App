import { StationMatcher } from '@/domain/station_matcher';
import type {
  LineStation,
  MatchedTripState,
  SimulationScenario,
} from '@/domain/types';
import type {
  LocationErrorHandler,
  LocationPosition,
  LocationProvider,
  LocationUpdateHandler,
} from '@/application/location/location_provider';

export type { SimulationScenario } from '@/domain/types';

export interface TripSimulatorState extends MatchedTripState {
  alertSent: boolean;
  scenario: SimulationScenario;
}

export class TripSimulator implements LocationProvider {
  private index = 0;
  private readonly matcher = new StationMatcher();
  private alertSent = false;
  private onLocationUpdate: LocationUpdateHandler | null = null;
  private lastPosition: LocationPosition | null = null;

  constructor(
    private readonly stations: LineStation[],
    private readonly destinationStationId: number,
  ) {}

  reset(): void {
    this.index = 0;
    this.alertSent = false;
    this.matcher.reset();
    this.lastPosition = null;
  }

  async startTracking(
    onUpdate: LocationUpdateHandler,
    _onError?: LocationErrorHandler,
  ): Promise<void> {
    this.onLocationUpdate = onUpdate;
  }

  async stopTracking(): Promise<void> {
    this.onLocationUpdate = null;
  }

  async getCurrentPosition(): Promise<LocationPosition> {
    if (this.lastPosition) return this.lastPosition;
    const station = this.stations[Math.min(this.index, this.stations.length - 1)];
    if (!station) throw new Error('A viagem não possui estações cadastradas.');
    return this.createPosition(station, 'movement');
  }

  next(scenario: SimulationScenario = 'movement'): TripSimulatorState {
    const station = this.stations[Math.min(this.index, this.stations.length - 1)];
    if (!station) {
      throw new Error('A viagem não possui estações cadastradas.');
    }

    const location = {
      stationId: station.stationId,
      latitude: station.latitude,
      longitude: station.longitude,
    };
    const position = this.createPosition(station, scenario);

    const result = this.matcher.observe(
      location,
      this.stations.map((item) => ({
        stationId: item.stationId,
        latitude: item.latitude,
        longitude: item.longitude,
      })),
      this.destinationStationId,
      scenario === 'weak-gps' ? 2 : scenario === 'tunnel' ? undefined : 0.08,
    );

    if (
      !this.alertSent &&
      result.locationState !== 'undefined' &&
      result.nextStationId === this.destinationStationId &&
      result.confidence >= 70
    ) {
      this.alertSent = true;
    }

    this.index = Math.min(this.index + 1, this.stations.length - 1);
    this.lastPosition = position;
    this.onLocationUpdate?.(position);

    return {
      ...result,
      alertSent: this.alertSent,
      scenario,
    };
  }

  private createPosition(
    station: LineStation,
    scenario: SimulationScenario,
  ): LocationPosition {
    return {
      latitude: station.latitude,
      longitude: station.longitude,
      accuracyMeters:
        scenario === 'weak-gps' ? 2000 : scenario === 'tunnel' ? undefined : 80,
      timestamp: Date.now(),
    };
  }
}