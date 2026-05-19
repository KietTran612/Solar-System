import { Vector3 } from 'three';
import type { CameraPose } from '@/types';

export interface CameraAnimation {
  from: CameraPose;
  to: CameraPose;
  durationMs: number;
  startedAtMs: number;
}

export function easeInOutCubic(value: number): number {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

export function createCameraAnimation(
  from: CameraPose,
  to: CameraPose,
  durationMs: number,
  startedAtMs: number,
): CameraAnimation {
  return { from, to, durationMs, startedAtMs };
}

export function sampleCameraAnimation(animation: CameraAnimation, nowMs: number): CameraPose {
  const progress = Math.min(1, Math.max(0, (nowMs - animation.startedAtMs) / animation.durationMs));
  const eased = easeInOutCubic(progress);
  const fromPosition = new Vector3(...animation.from.position);
  const toPosition = new Vector3(...animation.to.position);
  const fromTarget = new Vector3(...animation.from.target);
  const toTarget = new Vector3(...animation.to.target);

  return {
    position: fromPosition.lerp(toPosition, eased).toArray(),
    target: fromTarget.lerp(toTarget, eased).toArray(),
  };
}

export function isCameraAnimationComplete(animation: CameraAnimation, nowMs: number): boolean {
  return nowMs - animation.startedAtMs >= animation.durationMs;
}
