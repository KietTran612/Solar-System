import { Vector3 } from 'three';
import {
  DEFAULT_CAMERA_PRESETS,
  DEFAULT_SCENE_BOUNDS,
  MAX_ZOOM_DISTANCE,
  MIN_ZOOM_DISTANCE,
  VIEW_MODE_DURATION_MS,
} from './cameraConstants';
import type {
  CameraPose,
  CameraViewPreset,
  CelestialBodyRef,
  SceneBounds,
  ViewMode,
} from '@/types';

export function clampZoomDistance(distance: number): number {
  return Math.min(MAX_ZOOM_DISTANCE, Math.max(MIN_ZOOM_DISTANCE, distance));
}

export function resolveViewPreset(
  mode: ViewMode,
  sceneBounds: SceneBounds = DEFAULT_SCENE_BOUNDS,
): CameraViewPreset {
  if (!sceneBounds) {
    return DEFAULT_CAMERA_PRESETS[mode];
  }

  const center = new Vector3(...sceneBounds.center);
  const offset =
    mode === 'SolarSystem'
      ? new Vector3(0, sceneBounds.solarSystemRadius * 0.7, sceneBounds.solarSystemRadius * 1.9)
      : new Vector3(
          0,
          sceneBounds.galaxyRadius * 0.95,
          Math.min(sceneBounds.galaxyRadius * 2.05, MAX_ZOOM_DISTANCE),
        );

  const position = center.clone().add(offset);
  const distance = position.distanceTo(center);

  if (distance > MAX_ZOOM_DISTANCE) {
    position.sub(center).setLength(MAX_ZOOM_DISTANCE).add(center);
  }

  return {
    mode,
    position: position.toArray(),
    target: center.toArray(),
    durationMs: VIEW_MODE_DURATION_MS,
  };
}

export function calculateFocusPose(
  body: CelestialBodyRef,
  currentCameraDirection: Vector3,
): CameraPose {
  const target = new Vector3(...body.position);
  const distance = clampZoomDistance(body.radius * (body.focusDistanceMultiplier ?? 6));
  const direction =
    currentCameraDirection.lengthSq() > 0
      ? currentCameraDirection.clone().normalize()
      : new Vector3(0, 0.35, 1).normalize();

  return {
    target: target.toArray(),
    position: target.clone().add(direction.multiplyScalar(distance)).toArray(),
  };
}
