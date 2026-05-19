import type * as THREE from 'three';

export type CelestialBodyType =
  | 'star'
  | 'planet'
  | 'moon'
  | 'satellite'
  | 'ring'
  | 'asteroid'
  | 'comet'
  | 'galaxy';

export interface CelestialBodyData {
  id: string;
  name: string;
  type: CelestialBodyType;
  parentId?: string;
  mass: number;
  diameter: number;
  surfaceTemperature: number;
  orbitalRadius: number;
  orbitalPeriod: number;
  orbitalInclination: number;
  rotationPeriod: number;
  textureUrl: string;
  color: string;
  emissive?: string;
  description: string;
}

export interface CelestialDataMetadata {
  version: string;
  scaleDisclaimer: string;
  sizeScaleFactor: number;
  distanceScaleFactor: number;
}

export interface CelestialDataSet {
  metadata: CelestialDataMetadata;
  sun: CelestialBodyData;
  planets: CelestialBodyData[];
  satellites: CelestialBodyData[];
}

export interface CelestialBodyInstance {
  data: CelestialBodyData;
  mesh: THREE.Mesh | null;
  lodLevel: number;
  textureLoaded: boolean;
  visible: boolean;
  distanceFromCamera: number;
}

export interface CelestialBodyRef {
  id: string;
  name?: string;
  type: CelestialBodyType;
  position: [number, number, number];
  radius: number;
  parentId?: string;
  focusDistanceMultiplier?: number;
  labelPriority?: number;
  visible?: boolean;
  selected?: boolean;
  focused?: boolean;
}

export interface OrbitalBodyRef extends CelestialBodyRef {
  parentId?: string;
  orbitalRadius: number;
  orbitalPeriod: number;
  priority?: boolean;
}
