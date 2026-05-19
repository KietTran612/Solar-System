import type * as THREE from 'three';
import type { CelestialBodyType } from './CelestialBody';
import type { ViewMode } from './camera';

export interface ScreenPosition {
  x: number;
  y: number;
}

export interface InfoField {
  key: string;
  label: string;
  value: string;
}

export interface CelestialBodyInfoData {
  id: string;
  name?: string | null;
  type: CelestialBodyType;
  massKg?: number | null;
  diameterKm?: number | null;
  distanceFromSunKm?: number | null;
  distanceFromSunAu?: number | null;
  orbitalPeriodDays?: number | null;
  rotationPeriodHours?: number | null;
  averageSurfaceTemperatureC?: number | null;
  description?: string | null;
}

export interface GalaxyInfoData {
  id: 'milky-way';
  name?: string | null;
  type: 'galaxy';
  diameterLightYears?: number | null;
  estimatedStars?: string | number | null;
  ageBillionYears?: number | null;
  galaxyType?: string | null;
  description?: string | null;
}

export type InfoTargetData = CelestialBodyInfoData | GalaxyInfoData;

export interface CelestialBodyHitTarget {
  id: string;
  type: CelestialBodyType;
  objectRef: THREE.Object3D;
  hitProxyRef?: THREE.Object3D;
}

export interface CelestialBodyInfoState {
  selectedId: string | null;
  hoveredId: string | null;
  tooltipVisible: boolean;
  tooltipScreenPosition: ScreenPosition | null;
  viewMode: ViewMode;
}

export interface CelestialBodyInfoActions {
  selectBody: (id: string) => void;
  clearSelection: () => void;
  startHover: (id: string, screenPosition: ScreenPosition) => void;
  moveHover: (screenPosition: ScreenPosition) => void;
  endHover: (id?: string) => void;
  setViewMode: (viewMode: ViewMode) => void;
}
