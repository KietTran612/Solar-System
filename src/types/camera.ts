import type { Vector3Tuple } from 'three';
import type { ReactNode } from 'react';
import type { CelestialBodyRef } from './CelestialBody';
import type { SceneBounds } from './SceneState';

export type ViewMode = 'SolarSystem' | 'Galaxy';

export interface CameraPose {
  position: Vector3Tuple;
  target: Vector3Tuple;
}

export interface CameraViewPreset extends CameraPose {
  mode: ViewMode;
  durationMs: number;
}

export interface CameraControlState {
  viewMode: ViewMode;
  zoomDistance: number;
  labelsEnabled: boolean;
  focusedBodyId: string | null;
  selectedBodyId: string | null;
  isAnimating: boolean;
}

export interface LabelVisibilityRule {
  minDistance: number;
  maxDistance: number;
  priority: number;
}

export interface LODState {
  bodyId: string;
  visible: boolean;
  showMoons: boolean;
  showRings: boolean;
  detailLevel: 'high' | 'medium' | 'low' | 'hidden';
}

export interface CameraAnimationRequest {
  id: number;
  targetPose: CameraPose;
  durationMs: number;
  onComplete?: () => void;
}

export interface CameraControlsProviderProps {
  bodies: CelestialBodyRef[];
  sceneBounds?: SceneBounds;
  selectedBodyId?: string | null;
  performanceDegraded?: boolean;
  onLODChange?: (lodStates: LODState[]) => void;
  children: ReactNode;
}

export interface CameraControlsContextValue extends CameraControlState {
  bodies: CelestialBodyRef[];
  sceneBounds?: SceneBounds;
  performanceDegraded: boolean;
  animationRequest: CameraAnimationRequest | null;
  onLODChange?: (lodStates: LODState[]) => void;
  focusBody: (bodyId: string) => void;
  zoomInBody: (bodyId: string) => void;
  zoomOutBody: (bodyId: string) => void;
  goToGalaxy: () => void;
  goToSolarSystem: () => void;
  resetCamera: () => void;
  toggleLabels: () => void;
  completeAnimation: (requestId: number) => void;
  updateCurrentPose: (pose: CameraPose) => void;
  setZoomDistance: (distance: number) => void;
}
