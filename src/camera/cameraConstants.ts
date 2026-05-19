import type { CameraViewPreset, ViewMode } from '@/types';

export const MIN_ZOOM_DISTANCE = 2;
export const MAX_ZOOM_DISTANCE = 100_000;

export const FOCUS_BODY_DURATION_MS = 1_000;
export const VIEW_MODE_DURATION_MS = 2_000;
export const RESET_DURATION_MS = 1_000;

export const DEFAULT_SCENE_BOUNDS = {
  center: [0, 0, 0] as [number, number, number],
  solarSystemRadius: 400,
  galaxyRadius: 40_000,
};

export const DEFAULT_CAMERA_PRESETS = {
  SolarSystem: {
    mode: 'SolarSystem',
    position: [0, 280, 760],
    target: [0, 0, 0],
    durationMs: VIEW_MODE_DURATION_MS,
  },
  Galaxy: {
    mode: 'Galaxy',
    position: [0, 38_000, 82_000],
    target: [0, 0, 0],
    durationMs: VIEW_MODE_DURATION_MS,
  },
} satisfies Record<ViewMode, CameraViewPreset>;
