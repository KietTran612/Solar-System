import { describe, expect, it } from 'vitest';
import {
  createCameraAnimation,
  easeInOutCubic,
  isCameraAnimationComplete,
  sampleCameraAnimation,
} from './cameraAnimation';

describe('camera animation', () => {
  it('eases both ends of the animation curve', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBe(0.5);
  });

  it('samples interpolated camera pose by duration', () => {
    const animation = createCameraAnimation(
      { position: [0, 0, 0], target: [0, 0, 0] },
      { position: [10, 0, 0], target: [0, 10, 0] },
      1_000,
      100,
    );

    const midpoint = sampleCameraAnimation(animation, 600);

    expect(midpoint.position).toEqual([5, 0, 0]);
    expect(midpoint.target).toEqual([0, 5, 0]);
    expect(isCameraAnimationComplete(animation, 1_099)).toBe(false);
    expect(isCameraAnimationComplete(animation, 1_100)).toBe(true);
  });
});
