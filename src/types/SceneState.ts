import type * as THREE from 'three';
import type { CelestialBodyData, CelestialBodyRef, OrbitalBodyRef } from './CelestialBody';

export type QualityLevel = 'high' | 'medium' | 'low';

export interface ParticleSystemInstance {
  points: THREE.Points | null;
  particleCount: number;
  maxParticleCount: number;
  visible: boolean;
}

export interface SceneBounds {
  center: [number, number, number];
  solarSystemRadius: number;
  galaxyRadius: number;
}

export interface SceneState {
  initialized: boolean;
  loading: boolean;
  error: Error | null;
  currentFPS: number;
  averageFPS: number;
  qualityLevel: QualityLevel;
  selectedBodyId: string | null;
}

export interface SceneContextValue extends SceneState {
  camera: THREE.Camera | null;
  scene: THREE.Scene | null;
  renderer: THREE.WebGLRenderer | null;
  performanceDegraded: boolean;
  selectBody: (bodyId: string | null) => void;
  getCelestialBody: (bodyId: string) => CelestialBodyData | null;
  getAllBodies: () => CelestialBodyData[];
  getSceneBounds: () => SceneBounds;
  getCameraBodyRefs: () => CelestialBodyRef[];
  getOrbitalBodyRefs: () => OrbitalBodyRef[];
  applyOrbitalPositions: (positions: Record<string, [number, number, number]>) => void;
  onCameraMove: (callback: (camera: THREE.Camera) => void) => () => void;
  onBodySelect: (callback: (bodyId: string | null) => void) => () => void;
}
