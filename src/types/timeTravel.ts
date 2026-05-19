export type TimestampMs = number;
export type CelestialBodyId = string;
export type EphemerisSource = 'jpl' | 'kepler' | 'sbdb';

export interface SimulationTimeState {
  currentTimeUtcMs: TimestampMs;
  speedMultiplier: number;
  isPlaying: boolean;
  isCollapsed: boolean;
}

export interface TimeRange {
  startUtcMs: TimestampMs;
  endUtcMs: TimestampMs;
  key: string;
}

export interface EphemerisSample {
  timeUtcMs: TimestampMs;
  position: [number, number, number];
  velocity: [number, number, number];
  source: EphemerisSource;
}

export interface EphemerisEntry {
  celestialBodyId: CelestialBodyId;
  timeRange: TimeRange;
  samples: EphemerisSample[];
  source: EphemerisSource;
  byteSize: number;
  lastAccessedAt: number;
  isPinned: boolean;
}

export interface OrbitalElements {
  epochJd: number;
  semiMajorAxisAu: number;
  eccentricity: number;
  inclinationDeg: number;
  longitudeAscendingNodeDeg: number;
  argumentOfPeriapsisDeg: number;
  meanAnomalyDeg: number;
}

export interface FetchStatus {
  isLoading: boolean;
  showLoadingIndicator: boolean;
  usingFallback: boolean;
  warningMessage: string | null;
}

export type BodyPositionMap = Record<CelestialBodyId, [number, number, number]>;
export type EphemerisRequestPriority = 'current' | 'initial' | 'recovery' | 'prefetch';

export interface QueuedEphemerisRequest {
  id: string;
  celestialBodyId: CelestialBodyId;
  timeRange: TimeRange;
  priority: EphemerisRequestPriority;
  abortController: AbortController;
}
