import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { MAX_ZOOM_DISTANCE, MIN_ZOOM_DISTANCE } from './cameraConstants';
import { calculateFocusPose, clampZoomDistance, resolveViewPreset } from './cameraMath';
import type { CelestialBodyRef, SceneBounds } from '@/types';

describe('camera math', () => {
  it('clamps zoom distance to camera limits', () => {
    expect(clampZoomDistance(-10)).toBe(MIN_ZOOM_DISTANCE);
    expect(clampZoomDistance(250)).toBe(250);
    expect(clampZoomDistance(MAX_ZOOM_DISTANCE + 1)).toBe(MAX_ZOOM_DISTANCE);
  });

  it('resolves view presets from scene bounds without exceeding max zoom', () => {
    const bounds: SceneBounds = {
      center: [10, 0, -10],
      solarSystemRadius: 500,
      galaxyRadius: 80_000,
    };

    const preset = resolveViewPreset('Galaxy', bounds);
    const distance = new Vector3(...preset.position).distanceTo(new Vector3(...preset.target));

    expect(preset.mode).toBe('Galaxy');
    expect(preset.target).toEqual(bounds.center);
    expect(distance).toBeLessThanOrEqual(MAX_ZOOM_DISTANCE);
  });

  it('calculates focus pose using body radius and current camera direction', () => {
    const body: CelestialBodyRef = {
      id: 'earth',
      name: 'Earth',
      type: 'planet',
      position: [10, 0, 0],
      radius: 4,
    };

    const pose = calculateFocusPose(body, new Vector3(0, 0, 1));

    expect(pose.target).toEqual([10, 0, 0]);
    expect(pose.position).toEqual([10, 0, 24]);
  });
});
